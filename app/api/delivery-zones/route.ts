import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ALGERIA_WILAYAS } from "@/lib/commercial/wilayas";

const singleZoneSchema = z.object({
  mode: z.literal("single").default("single"),
  storeId: z.string().uuid(),
  wilayaCode: z.string().regex(/^(0[1-9]|[1-4][0-9]|5[0-8])$/),
  homeDeliveryPriceDzd: z.coerce.number().min(0),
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
      const freeMin = toNullableNumber(d.freeDeliveryMinOrderDzd);

      // Replace base wilaya zones for this store cleanly
      await supabase
        .from("delivery_zones")
        .delete()
        .eq("merchant_id", tenant.merchantId)
        .eq("store_id", d.storeId)
        .is("commune_name", null);

      const rows = ALGERIA_WILAYAS.map((w) => ({
        merchant_id: tenant.merchantId,
        store_id: d.storeId,
        wilaya_code: w.code,
        commune_name: null,
        home_delivery_enabled: true,
        home_delivery_price_dzd: d.homeDeliveryPriceDzd,
        office_pickup_enabled: true,
        office_pickup_price_dzd: d.officePickupPriceDzd,
        free_delivery_min_order_dzd: freeMin,
        is_active: true,
      }));

      const { error } = await supabase.from("delivery_zones").insert(rows);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }

      return NextResponse.json({ updatedCount: rows.length }, { status: 201 });
    }

    const parsed = singleZoneSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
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
          home_delivery_price_dzd: d.homeDeliveryPriceDzd,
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
        home_delivery_enabled: true,
        home_delivery_price_dzd: d.homeDeliveryPriceDzd,
        office_pickup_enabled: true,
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
