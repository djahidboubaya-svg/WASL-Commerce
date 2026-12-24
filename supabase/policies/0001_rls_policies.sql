-- ============================================================================
-- WASL Commerce — Row Level Security (RLS) Multi-Tenant Isolation Policies
-- Ensures strict tenant isolation at the PostgreSQL engine level.
-- ============================================================================

-- Helper: Check if current authenticated user is a Platform Super Admin
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.users
    WHERE id = (SELECT auth.uid())
      AND platform_role = 'super_admin'
      AND is_active = TRUE
  );
$$;

-- Helper: Check if current user is an active member of a given merchant
CREATE OR REPLACE FUNCTION public.is_member_of_merchant(target_merchant_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.merchant_members
    WHERE merchant_id = target_merchant_id
      AND user_id = (SELECT auth.uid())
      AND is_active = TRUE
  );
$$;

-- Helper: Check if current user holds one of the specified roles in a merchant
CREATE OR REPLACE FUNCTION public.has_merchant_role(
  target_merchant_id UUID,
  allowed_roles public.merchant_role[]
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.merchant_members
    WHERE merchant_id = target_merchant_id
      AND user_id = (SELECT auth.uid())
      AND is_active = TRUE
      AND role = ANY(allowed_roles)
  );
$$;

-- ----------------------------------------------------------------------------
-- ENABLE RLS ON ALL TABLES
-- ----------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_reservations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotion_usage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integration_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- USERS, ORGANIZATIONS & SUBSCRIPTION PLANS
-- ----------------------------------------------------------------------------
CREATE POLICY "users_self_read" ON public.users
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR public.is_platform_admin());

CREATE POLICY "users_self_update" ON public.users
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()))
  WITH CHECK (id = (SELECT auth.uid()));

CREATE POLICY "organizations_member_read" ON public.organizations
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.merchants m
      WHERE m.organization_id = organizations.id
        AND public.is_member_of_merchant(m.id)
    )
    OR public.is_platform_admin()
  );

CREATE POLICY "plans_public_read" ON public.subscription_plans
  FOR SELECT
  USING (is_active = TRUE OR public.is_platform_admin());

-- ----------------------------------------------------------------------------
-- MERCHANTS & MEMBERSHIPS
-- ----------------------------------------------------------------------------
CREATE POLICY "merchants_member_read" ON public.merchants
  FOR SELECT TO authenticated
  USING (
    public.is_member_of_merchant(id) OR public.is_platform_admin()
  );

CREATE POLICY "merchants_owner_update" ON public.merchants
  FOR UPDATE TO authenticated
  USING (
    public.has_merchant_role(id, ARRAY['business_owner']::public.merchant_role[])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.has_merchant_role(id, ARRAY['business_owner']::public.merchant_role[])
    OR public.is_platform_admin()
  );

CREATE POLICY "members_tenant_read" ON public.merchant_members
  FOR SELECT TO authenticated
  USING (
    public.is_member_of_merchant(merchant_id) OR public.is_platform_admin()
  );

CREATE POLICY "members_owner_insert" ON public.merchant_members
  FOR INSERT TO authenticated
  WITH CHECK (
    public.has_merchant_role(merchant_id, ARRAY['business_owner']::public.merchant_role[])
    OR public.is_platform_admin()
  );

CREATE POLICY "members_owner_update" ON public.merchant_members
  FOR UPDATE TO authenticated
  USING (
    public.has_merchant_role(merchant_id, ARRAY['business_owner']::public.merchant_role[])
    OR public.is_platform_admin()
  )
  WITH CHECK (
    public.has_merchant_role(merchant_id, ARRAY['business_owner']::public.merchant_role[])
    OR public.is_platform_admin()
  );

CREATE POLICY "members_owner_delete" ON public.merchant_members
  FOR DELETE TO authenticated
  USING (
    public.has_merchant_role(merchant_id, ARRAY['business_owner']::public.merchant_role[])
    OR public.is_platform_admin()
  );

-- ----------------------------------------------------------------------------
-- GENERIC TENANT-SCOPED POLICIES (STRICT merchant_id ISOLATION)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  tbl TEXT;
  tenant_tables TEXT[] := ARRAY[
    'subscriptions',
    'stores',
    'store_settings',
    'branches',
    'warehouses',
    'product_categories',
    'products',
    'product_images',
    'product_variants',
    'inventory',
    'inventory_movements',
    'stock_reservations',
    'customers',
    'customer_addresses',
    'delivery_methods',
    'delivery_zones',
    'orders',
    'order_items',
    'order_status_history',
    'promotions',
    'promotion_usage',
    'suppliers',
    'purchase_orders',
    'purchase_order_items',
    'delivery_integrations',
    'shipments',
    'shipment_events',
    'integration_events',
    'activity_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY tenant_tables LOOP
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_member_of_merchant(merchant_id) OR public.is_platform_admin());',
      tbl || '_tenant_select',
      tbl
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (public.is_member_of_merchant(merchant_id) OR public.is_platform_admin());',
      tbl || '_tenant_insert',
      tbl
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (public.is_member_of_merchant(merchant_id) OR public.is_platform_admin()) WITH CHECK (public.is_member_of_merchant(merchant_id) OR public.is_platform_admin());',
      tbl || '_tenant_update',
      tbl
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (public.has_merchant_role(merchant_id, ARRAY[''business_owner'', ''store_manager'']::public.merchant_role[]) OR public.is_platform_admin());',
      tbl || '_tenant_delete',
      tbl
    );
  END LOOP;
END $$;
