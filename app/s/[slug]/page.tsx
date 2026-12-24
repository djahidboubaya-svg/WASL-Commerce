import React from "react";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { StorefrontClient } from "@/components/storefront/StorefrontClient";

export default async function PublicStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createSupabaseServerClient();

  const { data: store } = await supabase
    .from("stores")
    .select("id, merchant_id, name, slug, description, contact_phone, status")
    .eq("slug", slug)
    .eq("status", "active")
    .single();

  if (!store) {
    notFound();
  }

  const [categoriesRes, productsRes, zonesRes] = await Promise.all([
    supabase
      .from("product_categories")
      .select("id, name_ar, name_fr")
      .eq("merchant_id", store.merchant_id)
      .or(`store_id.is.null,store_id.eq.${store.id}`)
      .order("sort_order", { ascending: true }),
    supabase
      .from("products")
      .select(
        "id, category_id, name_ar, name_fr, description_ar, regular_price_dzd, promo_price_dzd, product_images(id, storage_path, is_primary, sort_order), product_variants(id, sku, attributes, price_override_dzd)"
      )
      .eq("store_id", store.id)
      .eq("is_available", true)
      .order("is_featured", { ascending: false })
      .order("created_at", { ascending: false }),
    supabase
      .from("delivery_zones")
      .select(
        "wilaya_code, home_delivery_price_dzd, office_pickup_price_dzd, free_delivery_min_order_dzd"
      )
      .eq("store_id", store.id)
      .eq("is_active", true)
      .is("commune_name", null),
  ]);

  return (
    <StorefrontClient
      store={{
        id: store.id,
        name: store.name,
        slug: store.slug,
        description: store.description,
        contact_phone: store.contact_phone,
      }}
      categories={categoriesRes.data ?? []}
      products={(productsRes.data ?? []) as never}
      deliveryZones={zonesRes.data ?? []}
    />
  );
}
