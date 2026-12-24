import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertStoreBelongsToMerchant,
  AuthorizationError,
  requireTenantContext,
} from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updateProductSchema = z.object({
  storeId: z.string().uuid().optional(),
  categoryId: z.string().uuid().nullable().optional().or(z.literal("")),
  nameAr: z.string().trim().min(2).max(160).optional(),
  nameFr: z.string().trim().max(160).nullable().optional(),
  descriptionAr: z.string().trim().max(2000).nullable().optional(),
  descriptionFr: z.string().trim().max(2000).nullable().optional(),
  sku: z.string().trim().max(80).nullable().optional(),
  barcode: z.string().trim().max(80).nullable().optional(),
  regularPriceDzd: z.coerce.number().min(0).optional(),
  promoPriceDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
  costPriceDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
  isAvailable: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

function toNullableNumber(val: number | string | null | undefined): number | null {
  if (val === undefined || val === null || val === "") return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:write",
    });
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updatePayload: Record<string, unknown> = {};
    if (d.storeId !== undefined) updatePayload.store_id = d.storeId;
    if (d.categoryId !== undefined) updatePayload.category_id = d.categoryId || null;
    if (d.nameAr !== undefined) updatePayload.name_ar = d.nameAr;
    if (d.nameFr !== undefined) updatePayload.name_fr = d.nameFr || null;
    if (d.descriptionAr !== undefined) updatePayload.description_ar = d.descriptionAr || null;
    if (d.descriptionFr !== undefined) updatePayload.description_fr = d.descriptionFr || null;
    if (d.sku !== undefined) updatePayload.sku = d.sku || null;
    if (d.barcode !== undefined) updatePayload.barcode = d.barcode || null;
    if (d.regularPriceDzd !== undefined) updatePayload.regular_price_dzd = d.regularPriceDzd;
    if (d.promoPriceDzd !== undefined)
      updatePayload.promo_price_dzd = toNullableNumber(d.promoPriceDzd);
    if (d.costPriceDzd !== undefined)
      updatePayload.cost_price_dzd = toNullableNumber(d.costPriceDzd);
    if (d.isAvailable !== undefined) updatePayload.is_available = d.isAvailable;
    if (d.isFeatured !== undefined) updatePayload.is_featured = d.isFeatured;

    const supabase = await createSupabaseServerClient();
    if (d.storeId !== undefined) {
      await assertStoreBelongsToMerchant(supabase, d.storeId, tenant.merchantId);
    }

    if (
      d.regularPriceDzd !== undefined &&
      d.promoPriceDzd !== undefined
    ) {
      const promo = toNullableNumber(d.promoPriceDzd);
      if (promo !== null && promo > d.regularPriceDzd) {
        return NextResponse.json(
          { error: "Promotional price cannot exceed regular price" },
          { status: 400 }
        );
      }
    }

    const { data: product, error } = await supabase
      .from("products")
      .update(updatePayload)
      .eq("id", id)
      .eq("merchant_id", tenant.merchantId)
      .select(
        "id, store_id, category_id, name_ar, name_fr, slug, description_ar, description_fr, sku, barcode, regular_price_dzd, promo_price_dzd, cost_price_dzd, is_available, is_featured, created_at, stores(name), product_categories(name_ar, name_fr), product_images(id, storage_path, is_primary, sort_order), product_variants(id, sku, barcode, attributes, price_override_dzd, is_available, created_at)"
      )
      .single();

    if (error || !product) {
      return NextResponse.json(
        { error: error?.message ?? "Product not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ product });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update product" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:write",
    });
    const { id } = await context.params;
    const supabase = await createSupabaseServerClient();

    // Clean up orphaned product images in Supabase Storage before deleting product
    const { data: images } = await supabase
      .from("product_images")
      .select("storage_path")
      .eq("product_id", id)
      .eq("merchant_id", tenant.merchantId);

    const { error } = await supabase
      .from("products")
      .delete()
      .eq("id", id)
      .eq("merchant_id", tenant.merchantId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const storagePaths = (images ?? [])
      .map((img) => img.storage_path)
      .filter((p): p is string => Boolean(p) && !p.startsWith("http"));
    if (storagePaths.length > 0) {
      await supabase.storage.from("product-images").remove(storagePaths);
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete product" },
      { status: 500 }
    );
  }
}
