import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertStoreBelongsToMerchant,
  AuthorizationError,
  requireTenantContext,
} from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const singleZoneSchema = z.object({
  mode: z.literal("single").default("single"),
  storeId: z.string().uuid(),
  wilayaCode: z.string().regex(/^(0[1-9]|[1-4][0-9]|5[0-8])$/),
  homeDeliveryEnabled: z.boolean().default(true),
  homeDeliveryPriceDzd: z.coerce.number().min(0),
  officePickupEnabled: z.boolean().default(true),
  officePickupPriceDzd: z.coerce.number().min(0),
  freeDeliveryMinOrderDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
  isActive: z.boolean().default(true),
});

const bulkZonesSchema = z.object({
  mode: z.literal("bulk_all_58"),
  storeId: z.string().uuid(),
  homeDeliveryPriceDzd: z.coerce.number().min(0),
  officePickupPriceDzd: z.coerce.number().min(0),
  freeDeliveryMinOrderDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
});

function toNullableNumber(val: number | string | null | undefined): number | null {
  if (val === undefined || val === null || val === "") return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

export async function GET(request: Request) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "logistics:read",
    });
    const supabase = await createSupabaseServerClient();
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get("storeId");

    let query = supabase
      .from("delivery_zones")
      .select(
        "id, store_id, wilaya_code, home_delivery_enabled, home_delivery_price_dzd, office_pickup_enabled, office_pickup_price_dzd, free_delivery_min_order_dzd, is_active"
      )
      .eq("merchant_id", tenant.merchantId)
      .is("commune_name", null)
      .order("wilaya_code", { ascending: true });

    if (storeId) {
      query = query.eq("store_id", storeId);
    }

    const { data: zones, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ zones: zones ?? [] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load delivery zones" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "logistics:write",
    });
    const body = await request.json();
    const supabase = await createSupabaseServerClient();

    if (body?.mode === "bulk_all_58") {
      const parsed = bulkZonesSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
          { status: 400 }
        );
      }

      const d = parsed.data;
      await assertStoreBelongsToMerchant(supabase, d.storeId, tenant.merchantId);
      const freeMin = toNullableNumber(d.freeDeliveryMinOrderDzd);

      const { data: updatedCount, error } = await supabase.rpc(
        "bulk_upsert_delivery_zones",
        {
          p_merchant_id: tenant.merchantId,
          p_store_id: d.storeId,
          p_home_price: d.homeDeliveryPriceDzd,
          p_office_price: d.officePickupPriceDzd,
          p_free_min_order: freeMin,
        }
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ updatedCount: updatedCount ?? 58 }, { status: 201 });
    }

    const parsed = singleZoneSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    await assertStoreBelongsToMerchant(supabase, d.storeId, tenant.merchantId);
    const freeMin = toNullableNumber(d.freeDeliveryMinOrderDzd);

    const { data: existing } = await supabase
      .from("delivery_zones")
      .select("id")
      .eq("merchant_id", tenant.merchantId)
      .eq("store_id", d.storeId)
      .eq("wilaya_code", d.wilayaCode)
      .is("commune_name", null)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase
        .from("delivery_zones")
        .update({
          home_delivery_enabled: d.homeDeliveryEnabled,
          home_delivery_price_dzd: d.homeDeliveryPriceDzd,
          office_pickup_enabled: d.officePickupEnabled,
          office_pickup_price_dzd: d.officePickupPriceDzd,
          free_delivery_min_order_dzd: freeMin,
          is_active: d.isActive,
        })
        .eq("id", existing.id);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    } else {
      const { error } = await supabase.from("delivery_zones").insert({
        merchant_id: tenant.merchantId,
        store_id: d.storeId,
        wilaya_code: d.wilayaCode,
        commune_name: null,
        home_delivery_enabled: d.homeDeliveryEnabled,
        home_delivery_price_dzd: d.homeDeliveryPriceDzd,
        office_pickup_enabled: d.officePickupEnabled,
        office_pickup_price_dzd: d.officePickupPriceDzd,
        free_delivery_min_order_dzd: freeMin,
        is_active: d.isActive,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    return NextResponse.json({ saved: true }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save delivery zone" },
      { status: 500 }
    );
  }
}
