import React from "react";
import { requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BusinessCenterView } from "@/components/dashboard/BusinessCenterView";

export default async function DashboardPage() {
  const tenant = await requireTenantContext();
  const supabase = await createSupabaseServerClient();

  const [
    storesTotalRes,
    storesActiveRes,
    categoriesRes,
    productsTotalRes,
    productsAvailableRes,
    variantsRes,
    ordersRes,
    inventoryRes,
    activityRes,
    deliveryZonesRes,
    firstStoreRes,
  ] = await Promise.all([
    supabase
      .from("stores")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", tenant.merchantId),
    supabase
      .from("stores")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", tenant.merchantId)
      .eq("status", "active"),
    supabase
      .from("product_categories")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", tenant.merchantId),
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", tenant.merchantId),
    supabase
      .from("products")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", tenant.merchantId)
      .eq("is_available", true),
    supabase
      .from("product_variants")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", tenant.merchantId),
    supabase
      .from("orders")
      .select("status, total_dzd")
      .eq("merchant_id", tenant.merchantId),
    supabase
      .from("inventory")
      .select("quantity_on_hand, low_stock_threshold")
      .eq("merchant_id", tenant.merchantId),
    supabase
      .from("activity_logs")
      .select("id, action, resource_type, created_at, metadata")
      .eq("merchant_id", tenant.merchantId)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("delivery_zones")
      .select("id", { count: "exact", head: true })
      .eq("merchant_id", tenant.merchantId),
    supabase
      .from("stores")
      .select("slug")
      .eq("merchant_id", tenant.merchantId)
      .eq("status", "active")
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle(),
  ]);

  const orders = ordersRes.data ?? [];
  const ordersNew = orders.filter(
    (o) => o.status === "new" || o.status === "pending_confirmation"
  ).length;
  const confirmedRevenueDzd = orders
    .filter((o) =>
      ["confirmed", "preparing", "ready_for_shipping", "shipped", "delivered"].includes(
        o.status
      )
    )
    .reduce((sum, o) => sum + Number(o.total_dzd ?? 0), 0);

  const lowStockCount = (inventoryRes.data ?? []).filter(
    (i) => Number(i.quantity_on_hand) <= Number(i.low_stock_threshold)
  ).length;

  return (
    <BusinessCenterView
      merchantName={tenant.merchantName}
      merchantId={tenant.merchantId}
      role={tenant.role}
      stats={{
        storesTotal: storesTotalRes.count ?? 0,
        storesActive: storesActiveRes.count ?? 0,
        categoriesTotal: categoriesRes.count ?? 0,
        productsTotal: productsTotalRes.count ?? 0,
        productsAvailable: productsAvailableRes.count ?? 0,
        variantsTotal: variantsRes.count ?? 0,
        ordersTotal: orders.length,
        ordersNew,
        confirmedRevenueDzd,
        lowStockCount,
        deliveryZonesTotal: deliveryZonesRes.count ?? 0,
        primaryStoreSlug: firstStoreRes.data?.slug ?? null,
      }}
      recentActivity={
        (activityRes.data ?? []) as {
          id: string;
          action: string;
          resource_type: string;
          created_at: string;
          metadata: Record<string, unknown> | null;
        }[]
      }
    />
  );
}
