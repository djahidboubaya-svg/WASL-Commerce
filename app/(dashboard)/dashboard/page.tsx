import React from "react";
import { requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { BusinessCenterView } from "@/components/dashboard/BusinessCenterView";

export default async function DashboardPage() {
  const tenant = await requireTenantContext();
  const supabase = await createSupabaseServerClient();

  const [storesRes, categoriesRes, productsRes, variantsRes, activityRes] =
    await Promise.all([
      supabase
        .from("stores")
        .select("id, status")
        .eq("merchant_id", tenant.merchantId),
      supabase
        .from("product_categories")
        .select("id", { count: "exact", head: true })
        .eq("merchant_id", tenant.merchantId),
      supabase
        .from("products")
        .select("id, is_available")
        .eq("merchant_id", tenant.merchantId),
      supabase
        .from("product_variants")
        .select("id", { count: "exact", head: true })
        .eq("merchant_id", tenant.merchantId),
      supabase
        .from("activity_logs")
        .select("id, action, resource_type, created_at, metadata")
        .eq("merchant_id", tenant.merchantId)
        .order("created_at", { ascending: false })
        .limit(8),
    ]);

  const stores = storesRes.data ?? [];
  const products = productsRes.data ?? [];

  return (
    <BusinessCenterView
      merchantName={tenant.merchantName}
      merchantId={tenant.merchantId}
      role={tenant.role}
      stats={{
        storesTotal: stores.length,
        storesActive: stores.filter((s) => s.status === "active").length,
        categoriesTotal: categoriesRes.count ?? 0,
        productsTotal: products.length,
        productsAvailable: products.filter((p) => p.is_available).length,
        variantsTotal: variantsRes.count ?? 0,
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
