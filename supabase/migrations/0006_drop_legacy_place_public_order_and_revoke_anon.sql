-- ============================================================================
-- WASL Commerce — Migration 0006: Drop legacy 10-param place_public_order
-- overload and revoke unnecessary PUBLIC/anon EXECUTE on SECURITY DEFINER RPCs
-- ============================================================================

-- 1. Drop legacy 10-parameter overload of place_public_order (superseded by 11-param version in 0005)
DROP FUNCTION IF EXISTS public.place_public_order(
  TEXT, UUID, UUID, INTEGER, TEXT, TEXT, VARCHAR, TEXT, TEXT, public.delivery_type
);

-- 2. Revoke PUBLIC & anon EXECUTE on authenticated-only RPCs
REVOKE EXECUTE ON FUNCTION public.adjust_inventory_stock(
  UUID, UUID, UUID, UUID, INTEGER, public.inventory_movement_type, INTEGER, TEXT, UUID
) FROM PUBLIC, anon;

REVOKE EXECUTE ON FUNCTION public.bulk_upsert_delivery_zones(
  UUID, UUID, NUMERIC, NUMERIC, NUMERIC
) FROM PUBLIC, anon;

-- 3. Revoke PUBLIC, anon, authenticated EXECUTE on trigger functions (invoked by Postgres triggers only)
REVOKE EXECUTE ON FUNCTION public.guard_user_privileged_columns() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_merchant_status_column() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.handle_new_merchant_registration() FROM PUBLIC, anon, authenticated;
