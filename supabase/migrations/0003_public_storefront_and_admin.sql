-- ============================================================================
-- WASL Commerce — Phase 3 & Super Admin Foundation
-- 1. Public storefront read policies for active stores & available products
-- 2. Atomic COD public order placement RPC (server-validated pricing)
-- 3. Default Algerian SaaS subscription plans + Super Admin plan management
-- ============================================================================

-- 1. PUBLIC STOREFRONT READ POLICIES
CREATE POLICY "stores_public_active_read" ON public.stores
  FOR SELECT TO anon, authenticated
  USING (status = 'active');

CREATE POLICY "store_settings_public_active_read" ON public.store_settings
  FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = store_settings.store_id AND s.status = 'active'
    )
  );

CREATE POLICY "categories_public_active_read" ON public.product_categories
  FOR SELECT TO anon, authenticated
  USING (
    store_id IS NULL OR EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = product_categories.store_id AND s.status = 'active'
    )
  );

CREATE POLICY "products_public_active_read" ON public.products
  FOR SELECT TO anon, authenticated
  USING (
    is_available = TRUE AND EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = products.store_id AND s.status = 'active'
    )
  );

CREATE POLICY "variants_public_active_read" ON public.product_variants
  FOR SELECT TO anon, authenticated
  USING (
    is_available = TRUE AND EXISTS (
      SELECT 1
      FROM public.products p
      JOIN public.stores s ON s.id = p.store_id
      WHERE p.id = product_variants.product_id
        AND p.is_available = TRUE
        AND s.status = 'active'
    )
  );

-- 2. SUPER ADMIN WRITE POLICIES FOR SUBSCRIPTION PLANS
CREATE POLICY "plans_admin_write" ON public.subscription_plans
  FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- 3. ATOMIC PUBLIC COD ORDER PLACEMENT RPC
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
  v_total := v_subtotal + v_delivery_fee;

  -- Upsert customer by (merchant_id, phone)
  INSERT INTO public.customers (merchant_id, full_name, phone)
  VALUES (v_store.merchant_id, BTRIM(p_customer_name), BTRIM(p_customer_phone))
  ON CONFLICT (merchant_id, phone)
  DO UPDATE SET full_name = EXCLUDED.full_name, updated_at = NOW()
  RETURNING id INTO v_customer_id;

  v_order_number := 'WSL-' || to_char(NOW(), 'YYYYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text), 1, 5));

  INSERT INTO public.orders (
    merchant_id,
    store_id,
    customer_id,
    order_number,
    sales_channel,
    status,
    payment_method,
    delivery_type,
    customer_name,
    customer_phone,
    wilaya_code,
    commune_name,
    delivery_address,
    subtotal_dzd,
    discount_dzd,
    delivery_fee_dzd,
    total_dzd
  )
  VALUES (
    v_store.merchant_id,
    v_store.id,
    v_customer_id,
    v_order_number,
    'storefront',
    'new',
    'cod',
    p_delivery_type,
    BTRIM(p_customer_name),
    BTRIM(p_customer_phone),
    p_wilaya_code,
    BTRIM(p_commune_name),
    BTRIM(p_delivery_address),
    v_subtotal,
    0,
    v_delivery_fee,
    v_total
  )
  RETURNING id INTO v_order_id;

  INSERT INTO public.order_items (
    merchant_id,
    order_id,
    product_id,
    variant_id,
    product_name_snapshot,
    sku_snapshot,
    quantity,
    unit_price_dzd,
    unit_cost_dzd,
    line_total_dzd
  )
  VALUES (
    v_store.merchant_id,
    v_order_id,
    v_product.id,
    p_variant_id,
    v_item_name,
    v_sku,
    p_quantity,
    v_unit_price,
    v_product.cost_price_dzd,
    v_subtotal
  );

  INSERT INTO public.order_status_history (
    merchant_id,
    order_id,
    from_status,
    to_status,
    note
  )
  VALUES (
    v_store.merchant_id,
    v_order_id,
    NULL,
    'new',
    'Order placed via public storefront'
  );

  INSERT INTO public.activity_logs (
    merchant_id,
    action,
    resource_type,
    resource_id,
    metadata
  )
  VALUES (
    v_store.merchant_id,
    'order.created',
    'order',
    v_order_id,
    jsonb_build_object('order_number', v_order_number, 'total_dzd', v_total, 'wilaya_code', p_wilaya_code)
  );

  RETURN jsonb_build_object(
    'orderId', v_order_id,
    'orderNumber', v_order_number,
    'totalDzd', v_total
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.place_public_order(TEXT, UUID, UUID, INTEGER, TEXT, TEXT, VARCHAR, TEXT, TEXT, public.delivery_type) TO anon, authenticated;

-- 4. SEED DEFAULT ALGERIAN SUBSCRIPTION PLANS
INSERT INTO public.subscription_plans (
  code, name_ar, name_fr, name_en,
  monthly_price_dzd, annual_price_dzd,
  max_stores, max_products, max_monthly_orders, max_employees, max_warehouses, storage_limit_mb
)
VALUES
  ('starter', 'البداية (Starter)', 'Starter', 'Starter', 0, 0, 1, 100, 300, 2, 1, 512),
  ('business', 'الأعمال (Business)', 'Business', 'Business', 4500, 45000, 3, 2000, 3000, 10, 3, 2048),
  ('enterprise', 'المؤسسات (Enterprise)', 'Enterprise', 'Enterprise', 12000, 120000, 20, 25000, 50000, 50, 20, 10240)
ON CONFLICT (code) DO NOTHING;
