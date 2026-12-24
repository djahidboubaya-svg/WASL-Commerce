-- ============================================================================
-- WASL Commerce — Migration 0005: Security Hardening (P0), Atomic RPCs (P1),
-- Cross-Tenant Isolation & Missing FK Indexes
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PREVENT PRIVILEGE ESCALATION ON public.users & public.merchants
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.guard_user_privileged_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (NEW.platform_role IS DISTINCT FROM OLD.platform_role
      OR NEW.is_active IS DISTINCT FROM OLD.is_active)
     AND NOT public.is_platform_admin()
     AND current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    RAISE EXCEPTION 'Insufficient privileges to modify platform_role or is_active';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_user_privileged_columns ON public.users;
CREATE TRIGGER trg_guard_user_privileged_columns
  BEFORE UPDATE ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_user_privileged_columns();

CREATE OR REPLACE FUNCTION public.guard_merchant_status_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT public.is_platform_admin()
     AND current_user NOT IN ('postgres', 'service_role', 'supabase_admin') THEN
    RAISE EXCEPTION 'Only Platform Super Admins can change merchant status';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_merchant_status_column ON public.merchants;
CREATE TRIGGER trg_guard_merchant_status_column
  BEFORE UPDATE ON public.merchants
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_merchant_status_column();

-- ----------------------------------------------------------------------------
-- 2. LOCK DOWN public.subscriptions (SUPER ADMIN WRITE ONLY)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "subscriptions_tenant_insert" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_tenant_update" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_tenant_delete" ON public.subscriptions;
DROP POLICY IF EXISTS "subscriptions_admin_write" ON public.subscriptions;

CREATE POLICY "subscriptions_admin_write" ON public.subscriptions
  FOR ALL TO authenticated
  USING (public.is_platform_admin())
  WITH CHECK (public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- 3. CROSS-TENANT STORE OWNERSHIP HELPER & RLS HARDENING (NO readonly_analyst WRITES)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.store_belongs_to_merchant(
  target_store_id UUID,
  target_merchant_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.stores
    WHERE id = target_store_id
      AND merchant_id = target_merchant_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_active_merchant(target_merchant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.merchants
    WHERE id = target_merchant_id
      AND status = 'active'
  );
$$;

-- Tighten products write policies: require active merchant, write role, AND store ownership
DROP POLICY IF EXISTS "products_tenant_insert" ON public.products;
DROP POLICY IF EXISTS "products_tenant_update" ON public.products;

CREATE POLICY "products_tenant_insert" ON public.products
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
      AND public.store_belongs_to_merchant(store_id, merchant_id)
    )
  );

CREATE POLICY "products_tenant_update" ON public.products
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
      AND public.store_belongs_to_merchant(store_id, merchant_id)
    )
  );

-- Tighten delivery_zones write policies: verify store ownership & logistics write role
DROP POLICY IF EXISTS "delivery_zones_tenant_insert" ON public.delivery_zones;
DROP POLICY IF EXISTS "delivery_zones_tenant_update" ON public.delivery_zones;

CREATE POLICY "delivery_zones_tenant_insert" ON public.delivery_zones
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
      AND public.store_belongs_to_merchant(store_id, merchant_id)
    )
  );

CREATE POLICY "delivery_zones_tenant_update" ON public.delivery_zones
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
      AND public.store_belongs_to_merchant(store_id, merchant_id)
    )
  );

-- Tighten product_categories write policies
DROP POLICY IF EXISTS "product_categories_tenant_insert" ON public.product_categories;
DROP POLICY IF EXISTS "product_categories_tenant_update" ON public.product_categories;

CREATE POLICY "product_categories_tenant_insert" ON public.product_categories
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
      AND (store_id IS NULL OR public.store_belongs_to_merchant(store_id, merchant_id))
    )
  );

CREATE POLICY "product_categories_tenant_update" ON public.product_categories
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
      AND (store_id IS NULL OR public.store_belongs_to_merchant(store_id, merchant_id))
    )
  );

-- Tighten orders update policy: exclude readonly_analyst & inventory-only roles
DROP POLICY IF EXISTS "orders_tenant_update" ON public.orders;
CREATE POLICY "orders_tenant_update" ON public.orders
  FOR UPDATE TO authenticated
  USING (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager', 'sales_manager', 'order_processor']::public.merchant_role[]
      )
    )
  )
  WITH CHECK (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(merchant_id)
      AND public.has_merchant_role(
        merchant_id,
        ARRAY['business_owner', 'store_manager', 'sales_manager', 'order_processor']::public.merchant_role[]
      )
    )
  );

-- Tighten storage policies so readonly_analyst cannot upload/delete product images
DROP POLICY IF EXISTS "product_images_storage_tenant_insert" ON storage.objects;
DROP POLICY IF EXISTS "product_images_storage_tenant_delete" ON storage.objects;

CREATE POLICY "product_images_storage_tenant_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.has_merchant_role(
      ((storage.foldername(name))[1])::uuid,
      ARRAY['business_owner', 'store_manager']::public.merchant_role[]
    )
  );

CREATE POLICY "product_images_storage_tenant_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id = 'product-images'
    AND (storage.foldername(name))[1] ~ '^[0-9a-fA-F-]{36}$'
    AND public.has_merchant_role(
      ((storage.foldername(name))[1])::uuid,
      ARRAY['business_owner', 'store_manager']::public.merchant_role[]
    )
  );

-- ----------------------------------------------------------------------------
-- 4. FIX PUBLIC STOREFRONT POLICIES (ONLY ACTIVE MERCHANTS & ACTIVE STORES)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "stores_public_active_read" ON public.stores;
CREATE POLICY "stores_public_active_read" ON public.stores
  FOR SELECT TO anon, authenticated
  USING (
    status = 'active'
    AND public.is_active_merchant(merchant_id)
  );

DROP POLICY IF EXISTS "categories_public_active_read" ON public.product_categories;
CREATE POLICY "categories_public_active_read" ON public.product_categories
  FOR SELECT TO anon, authenticated
  USING (
    public.is_active_merchant(merchant_id)
    AND (
      (store_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.stores s
        WHERE s.id = product_categories.store_id
          AND s.merchant_id = product_categories.merchant_id
          AND s.status = 'active'
      ))
      OR (store_id IS NULL AND EXISTS (
        SELECT 1 FROM public.stores s
        WHERE s.merchant_id = product_categories.merchant_id
          AND s.status = 'active'
      ))
    )
  );

DROP POLICY IF EXISTS "products_public_active_read" ON public.products;
CREATE POLICY "products_public_active_read" ON public.products
  FOR SELECT TO anon, authenticated
  USING (
    is_available = TRUE
    AND public.is_active_merchant(merchant_id)
    AND EXISTS (
      SELECT 1 FROM public.stores s
      WHERE s.id = products.store_id
        AND s.merchant_id = products.merchant_id
        AND s.status = 'active'
    )
  );

-- ----------------------------------------------------------------------------
-- 5. UPGRADE place_public_order WITH IDEMPOTENCY, ACTIVE MERCHANT CHECK & DELIVERY FLAGS
-- ----------------------------------------------------------------------------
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
  p_delivery_type public.delivery_type DEFAULT 'home_delivery',
  p_idempotency_key TEXT DEFAULT NULL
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
  v_existing_order RECORD;
  v_customer_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_unit_price NUMERIC(12, 2);
  v_subtotal NUMERIC(12, 2);
  v_delivery_fee NUMERIC(12, 2) := 0;
  v_total NUMERIC(12, 2);
  v_sku TEXT;
  v_item_name TEXT;
  v_clean_key TEXT;
BEGIN
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100 THEN
    RAISE EXCEPTION 'Invalid quantity';
  END IF;

  IF p_wilaya_code !~ '^(0[1-9]|[1-4][0-9]|5[0-8])$' THEN
    RAISE EXCEPTION 'Invalid Algerian wilaya code';
  END IF;

  IF BTRIM(COALESCE(p_customer_name, '')) = '' OR BTRIM(COALESCE(p_customer_phone, '')) = '' THEN
    RAISE EXCEPTION 'Customer name and phone are required';
  END IF;

  SELECT s.id, s.merchant_id, s.name
  INTO v_store
  FROM public.stores s
  JOIN public.merchants m ON m.id = s.merchant_id
  WHERE s.slug = p_store_slug
    AND s.status = 'active'
    AND m.status = 'active'
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Store not found or inactive';
  END IF;

  -- Idempotency check: prevent duplicate COD orders on double-click / retry
  v_clean_key := NULLIF(BTRIM(COALESCE(p_idempotency_key, '')), '');
  IF v_clean_key IS NOT NULL THEN
    SELECT id, order_number, subtotal_dzd, delivery_fee_dzd, total_dzd
    INTO v_existing_order
    FROM public.orders
    WHERE merchant_id = v_store.merchant_id
      AND idempotency_key = v_clean_key
    LIMIT 1;

    IF FOUND THEN
      RETURN jsonb_build_object(
        'orderId', v_existing_order.id,
        'orderNumber', v_existing_order.order_number,
        'subtotalDzd', v_existing_order.subtotal_dzd,
        'deliveryFeeDzd', v_existing_order.delivery_fee_dzd,
        'totalDzd', v_existing_order.total_dzd,
        'deduplicated', TRUE
      );
    END IF;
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

  -- Compute server-validated delivery fee and enforce enabled delivery types
  SELECT
    home_delivery_enabled,
    home_delivery_price_dzd,
    office_pickup_enabled,
    office_pickup_price_dzd,
    free_delivery_min_order_dzd
  INTO v_zone
  FROM public.delivery_zones
  WHERE store_id = v_store.id
    AND merchant_id = v_store.merchant_id
    AND wilaya_code = p_wilaya_code
    AND is_active = TRUE
  ORDER BY commune_name NULLS LAST
  LIMIT 1;

  IF FOUND THEN
    IF p_delivery_type = 'office_pickup' THEN
      IF NOT v_zone.office_pickup_enabled THEN
        RAISE EXCEPTION 'Office pickup is not available for this wilaya';
      END IF;
      v_delivery_fee := COALESCE(v_zone.office_pickup_price_dzd, 0);
    ELSE
      IF NOT v_zone.home_delivery_enabled THEN
        RAISE EXCEPTION 'Home delivery is not available for this wilaya';
      END IF;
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
    merchant_id, store_id, customer_id, order_number, idempotency_key,
    sales_channel, status, payment_method, delivery_type,
    customer_name, customer_phone, wilaya_code, commune_name, delivery_address,
    subtotal_dzd, discount_dzd, delivery_fee_dzd, total_dzd
  )
  VALUES (
    v_store.merchant_id, v_store.id, v_customer_id, v_order_number, v_clean_key,
    'storefront', 'new', 'cod', p_delivery_type,
    BTRIM(p_customer_name), BTRIM(p_customer_phone), p_wilaya_code,
    BTRIM(p_commune_name), BTRIM(p_delivery_address),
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

GRANT EXECUTE ON FUNCTION public.place_public_order(
  TEXT, UUID, UUID, INTEGER, TEXT, TEXT, VARCHAR, TEXT, TEXT, public.delivery_type, TEXT
) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. ATOMIC INVENTORY ADJUSTMENT RPC (NO RACE CONDITIONS + VARIANT SUPPORT)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.adjust_inventory_stock(
  p_merchant_id UUID,
  p_warehouse_id UUID,
  p_product_id UUID,
  p_variant_id UUID,
  p_quantity_delta INTEGER,
  p_movement_type public.inventory_movement_type,
  p_low_stock_threshold INTEGER DEFAULT 5,
  p_notes TEXT DEFAULT NULL,
  p_actor_user_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing RECORD;
  v_next_qty INTEGER;
  v_inv_id UUID;
BEGIN
  IF p_quantity_delta = 0 THEN
    RAISE EXCEPTION 'Quantity delta cannot be zero';
  END IF;

  -- Verify caller has inventory write permission for this merchant
  IF NOT (
    public.is_platform_admin()
    OR public.has_merchant_role(
      p_merchant_id,
      ARRAY['business_owner', 'inventory_manager', 'warehouse_employee']::public.merchant_role[]
    )
  ) THEN
    RAISE EXCEPTION 'Forbidden: missing inventory write permission';
  END IF;

  -- Verify warehouse and product belong to merchant
  IF NOT EXISTS (
    SELECT 1 FROM public.warehouses WHERE id = p_warehouse_id AND merchant_id = p_merchant_id
  ) THEN
    RAISE EXCEPTION 'Warehouse not found for merchant';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.products WHERE id = p_product_id AND merchant_id = p_merchant_id
  ) THEN
    RAISE EXCEPTION 'Product not found for merchant';
  END IF;

  SELECT id, quantity_on_hand, quantity_reserved
  INTO v_existing
  FROM public.inventory
  WHERE merchant_id = p_merchant_id
    AND warehouse_id = p_warehouse_id
    AND product_id = p_product_id
    AND variant_id IS NOT DISTINCT FROM p_variant_id
  FOR UPDATE;

  IF FOUND THEN
    v_next_qty := v_existing.quantity_on_hand + p_quantity_delta;
    IF v_next_qty < v_existing.quantity_reserved THEN
      RAISE EXCEPTION 'Resulting stock (%) cannot be lower than reserved quantity (%)', v_next_qty, v_existing.quantity_reserved;
    END IF;

    UPDATE public.inventory
    SET quantity_on_hand = v_next_qty,
        low_stock_threshold = COALESCE(p_low_stock_threshold, low_stock_threshold),
        updated_at = NOW()
    WHERE id = v_existing.id;

    v_inv_id := v_existing.id;
  ELSE
    IF p_quantity_delta < 0 THEN
      RAISE EXCEPTION 'Initial stock cannot be negative';
    END IF;

    INSERT INTO public.inventory (
      merchant_id, warehouse_id, product_id, variant_id,
      quantity_on_hand, quantity_reserved, low_stock_threshold
    )
    VALUES (
      p_merchant_id, p_warehouse_id, p_product_id, p_variant_id,
      p_quantity_delta, 0, COALESCE(p_low_stock_threshold, 5)
    )
    RETURNING id INTO v_inv_id;

    v_next_qty := p_quantity_delta;
  END IF;

  INSERT INTO public.inventory_movements (
    merchant_id, warehouse_id, product_id, variant_id,
    movement_type, quantity_delta, reference_type, notes, created_by
  )
  VALUES (
    p_merchant_id, p_warehouse_id, p_product_id, p_variant_id,
    p_movement_type, p_quantity_delta, 'manual', NULLIF(BTRIM(COALESCE(p_notes, '')), ''), p_actor_user_id
  );

  RETURN jsonb_build_object(
    'inventoryId', v_inv_id,
    'quantityOnHand', v_next_qty
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.adjust_inventory_stock(
  UUID, UUID, UUID, UUID, INTEGER, public.inventory_movement_type, INTEGER, TEXT, UUID
) TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. ATOMIC BULK UPSERT FOR 58-WILAYA DELIVERY ZONES
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.bulk_upsert_delivery_zones(
  p_merchant_id UUID,
  p_store_id UUID,
  p_home_price NUMERIC(12, 2),
  p_office_price NUMERIC(12, 2),
  p_free_min_order NUMERIC(12, 2) DEFAULT NULL
)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_wilaya_num INTEGER;
  v_code VARCHAR(2);
  v_count INTEGER := 0;
BEGIN
  IF NOT (
    public.is_platform_admin()
    OR (
      public.is_active_merchant(p_merchant_id)
      AND public.has_merchant_role(
        p_merchant_id,
        ARRAY['business_owner', 'store_manager']::public.merchant_role[]
      )
      AND public.store_belongs_to_merchant(p_store_id, p_merchant_id)
    )
  ) THEN
    RAISE EXCEPTION 'Forbidden: store does not belong to merchant or missing permission';
  END IF;

  FOR v_wilaya_num IN 1..58 LOOP
    v_code := lpad(v_wilaya_num::text, 2, '0');
    INSERT INTO public.delivery_zones (
      merchant_id, store_id, wilaya_code, commune_name,
      home_delivery_enabled, home_delivery_price_dzd,
      office_pickup_enabled, office_pickup_price_dzd,
      free_delivery_min_order_dzd, is_active
    )
    VALUES (
      p_merchant_id, p_store_id, v_code, NULL,
      TRUE, p_home_price,
      TRUE, p_office_price,
      p_free_min_order, TRUE
    )
    ON CONFLICT (store_id, wilaya_code) WHERE commune_name IS NULL
    DO UPDATE SET
      home_delivery_price_dzd = EXCLUDED.home_delivery_price_dzd,
      office_pickup_price_dzd = EXCLUDED.office_pickup_price_dzd,
      free_delivery_min_order_dzd = EXCLUDED.free_delivery_min_order_dzd,
      is_active = TRUE,
      updated_at = NOW();

    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$$;

GRANT EXECUTE ON FUNCTION public.bulk_upsert_delivery_zones(
  UUID, UUID, NUMERIC, NUMERIC, NUMERIC
) TO authenticated;

-- ----------------------------------------------------------------------------
-- 8. MISSING FOREIGN KEY & QUERY PERFORMANCE INDEXES
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON public.order_status_history(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inventory_merchant_product ON public.inventory(merchant_id, product_id);
CREATE INDEX IF NOT EXISTS idx_orders_merchant_created ON public.orders(merchant_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 9. PROVISION DEFAULT STARTER SUBSCRIPTION ON NEW MERCHANT REGISTRATION
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_merchant_registration()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_full_name TEXT;
  v_business_name TEXT;
  v_phone TEXT;
  v_locale TEXT;
  v_base_slug TEXT;
  v_slug TEXT;
  v_org_id UUID;
  v_merchant_id UUID;
  v_starter_plan_id UUID;
BEGIN
  v_full_name := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'full_name', '')), '');
  v_business_name := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'business_name', '')), '');
  v_phone := NULLIF(BTRIM(COALESCE(NEW.raw_user_meta_data->>'phone', '')), '');
  v_locale := COALESCE(NEW.raw_user_meta_data->>'locale', 'ar');

  IF v_locale NOT IN ('ar', 'fr', 'en') THEN
    v_locale := 'ar';
  END IF;

  INSERT INTO public.users (id, email, full_name, phone, preferred_locale, platform_role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(v_full_name, split_part(NEW.email, '@', 1)),
    v_phone,
    v_locale,
    'user'
  )
  ON CONFLICT (id) DO NOTHING;

  IF v_business_name IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.merchant_members WHERE user_id = NEW.id
  ) THEN
    v_base_slug := LEFT(
      TRIM(BOTH '-' FROM regexp_replace(lower(v_business_name), '[^a-z0-9]+', '-', 'g')),
      40
    );

    IF v_base_slug = '' THEN
      v_base_slug := 'merchant';
    END IF;

    v_slug := v_base_slug || '-' || substr(md5(gen_random_uuid()::text), 1, 5);

    INSERT INTO public.organizations (legal_name, country_code)
    VALUES (v_business_name, 'DZ')
    RETURNING id INTO v_org_id;

    INSERT INTO public.merchants (organization_id, business_name, slug, contact_email, contact_phone, status)
    VALUES (v_org_id, v_business_name, v_slug, NEW.email, v_phone, 'active')
    RETURNING id INTO v_merchant_id;

    INSERT INTO public.merchant_members (merchant_id, user_id, role, is_active)
    VALUES (v_merchant_id, NEW.id, 'business_owner', TRUE);

    -- Attach default Starter subscription if plan exists
    SELECT id INTO v_starter_plan_id
    FROM public.subscription_plans
    WHERE code = 'starter' AND is_active = TRUE
    LIMIT 1;

    IF v_starter_plan_id IS NOT NULL THEN
      INSERT INTO public.subscriptions (
        merchant_id, plan_id, status, billing_cycle, current_period_start, current_period_end
      )
      VALUES (
        v_merchant_id, v_starter_plan_id, 'trialing', 'monthly', NOW(), NOW() + INTERVAL '30 days'
      );
    END IF;

    INSERT INTO public.activity_logs (merchant_id, actor_user_id, action, resource_type, resource_id, metadata)
    VALUES (
      v_merchant_id, NEW.id, 'merchant.registered', 'merchant', v_merchant_id,
      jsonb_build_object('locale', v_locale)
    );
  END IF;

  RETURN NEW;
END;
$$;
