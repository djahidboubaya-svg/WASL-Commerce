import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const createWarehouseSchema = z.object({
  action: z.literal("create_warehouse"),
  name: z.string().trim().min(2).max(120),
  code: z.string().trim().min(2).max(32),
  wilayaCode: z.string().max(2).optional().or(z.literal("")),
  address: z.string().trim().max(300).optional().or(z.literal("")),
});

const adjustStockSchema = z.object({
  action: z.literal("adjust_stock"),
  warehouseId: z.string().uuid(),
  productId: z.string().uuid(),
  quantityDelta: z.coerce.number().int().refine((v) => v !== 0, "Delta cannot be 0"),
  movementType: z
    .enum([
      "initial_stock",
      "purchase_receipt",
      "manual_adjustment",
      "return_restock",
      "sale_deduction",
    ])
    .default("manual_adjustment"),
  lowStockThreshold: z.coerce.number().int().min(0).default(5),
  notes: z.string().trim().max(300).optional().or(z.literal("")),
});

export async function GET() {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "inventory:read",
    });
    const supabase = await createSupabaseServerClient();

    const [warehousesRes, inventoryRes, productsRes] = await Promise.all([
      supabase
        .from("warehouses")
        .select("id, name, code, wilaya_code, address, is_default, is_active, created_at")
        .eq("merchant_id", tenant.merchantId)
        .order("created_at", { ascending: false }),
      supabase
        .from("inventory")
        .select(
          "id, warehouse_id, product_id, quantity_on_hand, quantity_reserved, low_stock_threshold, updated_at, warehouses(name, code), products(name_ar, sku)"
        )
        .eq("merchant_id", tenant.merchantId)
        .order("updated_at", { ascending: false }),
      supabase
        .from("products")
        .select("id, name_ar, sku")
        .eq("merchant_id", tenant.merchantId)
        .order("name_ar", { ascending: true }),
    ]);

    return NextResponse.json({
      warehouses: warehousesRes.data ?? [],
      inventory: inventoryRes.data ?? [],
      products: productsRes.data ?? [],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load inventory" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "inventory:write",
    });
    const body = await request.json();
    const supabase = await createSupabaseServerClient();

    if (body?.action === "create_warehouse") {
      const parsed = createWarehouseSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
          { status: 400 }
        );
      }

      const { data: warehouse, error } = await supabase
        .from("warehouses")
        .insert({
          merchant_id: tenant.merchantId,
          name: parsed.data.name,
          code: parsed.data.code.toUpperCase(),
          wilaya_code: parsed.data.wilayaCode || null,
          address: parsed.data.address || null,
          is_active: true,
        })
        .select("id, name, code, wilaya_code, address")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ warehouse }, { status: 201 });
    }

    if (body?.action === "adjust_stock") {
      const parsed = adjustStockSchema.safeParse(body);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
          { status: 400 }
        );
      }

      const {
        warehouseId,
        productId,
        quantityDelta,
        movementType,
        lowStockThreshold,
        notes,
      } = parsed.data;

      const { data: existing } = await supabase
        .from("inventory")
        .select("id, quantity_on_hand, quantity_reserved")
        .eq("merchant_id", tenant.merchantId)
        .eq("warehouse_id", warehouseId)
        .eq("product_id", productId)
        .is("variant_id", null)
        .maybeSingle();

      if (existing) {
        const nextQty = existing.quantity_on_hand + quantityDelta;
        if (nextQty < existing.quantity_reserved) {
          return NextResponse.json(
            { error: "Resulting stock cannot be lower than reserved quantity" },
            { status: 400 }
          );
        }

        const { error: updateErr } = await supabase
          .from("inventory")
          .update({
            quantity_on_hand: nextQty,
            low_stock_threshold: lowStockThreshold,
          })
          .eq("id", existing.id);

        if (updateErr) {
          return NextResponse.json({ error: updateErr.message }, { status: 500 });
        }
      } else {
        if (quantityDelta < 0) {
          return NextResponse.json(
            { error: "Initial stock cannot be negative" },
            { status: 400 }
          );
        }
        const { error: insertErr } = await supabase.from("inventory").insert({
          merchant_id: tenant.merchantId,
          warehouse_id: warehouseId,
          product_id: productId,
          variant_id: null,
          quantity_on_hand: quantityDelta,
          quantity_reserved: 0,
          low_stock_threshold: lowStockThreshold,
        });

        if (insertErr) {
          return NextResponse.json({ error: insertErr.message }, { status: 500 });
        }
      }

      await supabase.from("inventory_movements").insert({
        merchant_id: tenant.merchantId,
        warehouse_id: warehouseId,
        product_id: productId,
        movement_type: movementType,
        quantity_delta: quantityDelta,
        reference_type: "manual",
        notes: notes || null,
        created_by: tenant.userId,
      });

      return NextResponse.json({ adjusted: true }, { status: 201 });
    }

    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Inventory error" },
      { status: 500 }
    );
  }
}
