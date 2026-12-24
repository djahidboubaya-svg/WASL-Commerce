-- ============================================================================
-- WASL Commerce — Phase 3 Completion: Product Images Storage & 58-Wilaya Delivery Fees
-- ============================================================================

-- 1. PUBLIC STORAGE BUCKET FOR PRODUCT IMAGES (5MB max, images only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'product-images',
  'product-images',
  TRUE,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS policies (strictly scoped by merchant_id folder prefix)
CREATE POLICY "product_images_storage_public_read"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'product-images');

CREATE POLICY "product_images_storage_tenant_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_member_of_merchant(((storage.foldername(name))[1])::uuid)
  );

CREATE POLICY "product_images_storage_tenant_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.is_member_of_merchant(((storage.foldername(name))[1])::uuid)
  );

-- 2. PUBLIC READ POLICIES FOR PRODUCT IMAGES & DELIVERY ZONES
CREATE POLICY "product_images_public_active_read" ON public.product_images
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      JOIN public.stores s ON s.id = p.store_id
      WHERE p.id = product_images.product_id
        AND p.is_available = TRUE
        AND s.status = 'active'
    )
  );

CREATE POLICY "delivery_zones_public_active_read" ON public.delivery_zones
  FOR SELECT TO anon, authenticated
  USING (
    is_active = TRUE AND EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = delivery_zones.store_id AND s.status = 'active'
    )
  );

-- Unique constraint per (store_id, wilaya_code) for clean upsert
CREATE UNIQUE INDEX IF NOT EXISTS idx_delivery_zones_store_wilaya_unique
  ON public.delivery_zones(store_id, wilaya_code)
  WHERE commune_name IS NULL;

-- 3. UPGRADE place_public_order TO COMPUTE REAL 58-WILAYA DELIVERY FEES SERVER-SIDE
CREATE OR REPLACE FUNCTION public.place_public_order(
  p_store_slug TEXT,
  p_product_id UUID,
  p_variant_id UUID,
  p_quantity INTEGER,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_wilaya_code VARCHAR(2),
  p_commune_name TEXT,
  p_delivery_address TEXT,
  p_delivery_type public.delivery_type DEFAULT 'home_delivery'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_store RECORD;
  v_product RECORD;
  v_variant RECORD;
  v_zone RECORD;
  v_customer_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_unit_price NUMERIC(12, 2);
  v_subtotal NUMERIC(12, 2);
  v_delivery_fee NUMERIC(12, 2) := 0;
  v_total NUMERIC(12, 2);
  v_sku TEXT;
  v_item_name TEXT;
BEGIN
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100 THEN
    RAISE EXCEPTION 'Invalid quantity';
  END IF;

  IF BTRIM(COALESCE(p_customer_name, '')) = '' OR BTRIM(COALESCE(p_customer_phone, '')) = '' THEN
    RAISE EXCEPTION 'Customer name and phone are required';
  END IF;

  SELECT id, merchant_id, name
  INTO v_store
  FROM public.stores
  WHERE slug = p_store_slug AND status = 'active'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Store not found or inactive';
  END IF;

  SELECT id, name_ar, name_fr, sku, regular_price_dzd, promo_price_dzd, cost_price_dzd
  INTO v_product
  FROM public.products
  WHERE id = p_product_id
    AND store_id = v_store.id
    AND merchant_id = v_store.merchant_id
    AND is_available = TRUE
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Product not found or unavailable';
  END IF;

  v_unit_price := COALESCE(v_product.promo_price_dzd, v_product.regular_price_dzd);
  v_sku := v_product.sku;
  v_item_name := v_product.name_ar;

  IF p_variant_id IS NOT NULL THEN
    SELECT id, sku, attributes, price_override_dzd
    INTO v_variant
    FROM public.product_variants
    WHERE id = p_variant_id
      AND product_id = v_product.id
      AND merchant_id = v_store.merchant_id
      AND is_available = TRUE
    LIMIT 1;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Variant not found or unavailable';
    END IF;

    IF v_variant.price_override_dzd IS NOT NULL THEN
      v_unit_price := v_variant.price_override_dzd;
    END IF;
    v_sku := v_variant.sku;
  END IF;

  v_subtotal := v_unit_price * p_quantity;

  -- Compute server-validated delivery fee from store's delivery_zones
  SELECT
    home_delivery_enabled,
    home_delivery_price_dzd,
    office_pickup_enabled,
    office_pickup_price_dzd,
    free_delivery_min_order_dzd
  INTO v_zone
  FROM public.delivery_zones
  WHERE store_id = v_store.id
    AND wilaya_code = p_wilaya_code
    AND is_active = TRUE
  ORDER BY commune_name NULLS LAST
  LIMIT 1;

  IF FOUND THEN
    IF p_delivery_type = 'office_pickup' THEN
      v_delivery_fee := COALESCE(v_zone.office_pickup_price_dzd, 0);
    ELSE
      v_delivery_fee := COALESCE(v_zone.home_delivery_price_dzd, 0);
    END IF;

    IF v_zone.free_delivery_min_order_dzd IS NOT NULL
       AND v_subtotal >= v_zone.free_delivery_min_order_dzd THEN
      v_delivery_fee := 0;
    END IF;
  END IF;

  v_total := v_subtotal + v_delivery_fee;

  INSERT INTO public.customers (merchant_id, full_name, phone)
  VALUES (v_store.merchant_id, BTRIM(p_customer_name), BTRIM(p_customer_phone))
  ON CONFLICT (merchant_id, phone)
  DO UPDATE SET full_name = EXCLUDED.full_name, updated_at = NOW()
  RETURNING id INTO v_customer_id;

  v_order_number := 'WSL-' || to_char(NOW(), 'YYYYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 5));

  INSERT INTO public.orders (
    merchant_id, store_id, customer_id, order_number, sales_channel, status,
    payment_method, delivery_type, customer_name, customer_phone,
    wilaya_code, commune_name, delivery_address,
    subtotal_dzd, discount_dzd, delivery_fee_dzd, total_dzd
  )
  VALUES (
    v_store.merchant_id, v_store.id, v_customer_id, v_order_number, 'storefront', 'new',
    'cod', p_delivery_type, BTRIM(p_customer_name), BTRIM(p_customer_phone),
    p_wilaya_code, BTRIM(p_commune_name), BTRIM(p_delivery_address),
    v_subtotal, 0, v_delivery_fee, v_total
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.order_items (
    merchant_id, order_id, product_id, variant_id,
    product_name_snapshot, sku_snapshot, quantity,
    unit_price_dzd, unit_cost_dzd, line_total_dzd
  )
  VALUES (
    v_store.merchant_id, v_order_id, v_product.id, p_variant_id,
    v_item_name, v_sku, p_quantity,
    v_unit_price, v_product.cost_price_dzd, v_subtotal
  );

  INSERT INTO public.order_status_history (
    merchant_id, order_id, from_status, to_status, note
  )
  VALUES (
    v_store.merchant_id, v_order_id, NULL, 'new', 'Order placed via public storefront'
  );

  INSERT INTO public.activity_logs (
    merchant_id, action, resource_type, resource_id, metadata
  )
  VALUES (
    v_store.merchant_id, 'order.created', 'order', v_order_id,
    jsonb_build_object(
      'order_number', v_order_number,
      'subtotal_dzd', v_subtotal,
      'delivery_fee_dzd', v_delivery_fee,
      'total_dzd', v_total,
      'wilaya_code', p_wilaya_code
    )
  );

  RETURN jsonb_build_object(
    'orderId', v_order_id,
    'orderNumber', v_order_number,
    'subtotalDzd', v_subtotal,
    'deliveryFeeDzd', v_delivery_fee,
    'totalDzd', v_total
  );
END;
$$;
