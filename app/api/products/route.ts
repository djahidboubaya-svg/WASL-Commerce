import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertStoreBelongsToMerchant,
  AuthorizationError,
  requireTenantContext,
} from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/commercial/helpers";

const variantInputSchema = z.object({
  sku: z.string().trim().min(1).max(80),
  barcode: z.string().trim().max(80).optional().or(z.literal("")),
  attributes: z.record(z.string(), z.string()).default({}),
  priceOverrideDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
  isAvailable: z.boolean().default(true),
});

const createProductSchema = z.object({
  storeId: z.string().uuid(),
  categoryId: z.string().uuid().nullable().optional().or(z.literal("")),
  nameAr: z.string().trim().min(2).max(160),
  nameFr: z.string().trim().max(160).optional().or(z.literal("")),
  descriptionAr: z.string().trim().max(2000).optional().or(z.literal("")),
  descriptionFr: z.string().trim().max(2000).optional().or(z.literal("")),
  sku: z.string().trim().max(80).optional().or(z.literal("")),
  barcode: z.string().trim().max(80).optional().or(z.literal("")),
  regularPriceDzd: z.coerce.number().min(0),
  promoPriceDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
  costPriceDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
  isAvailable: z.boolean().default(true),
  isFeatured: z.boolean().default(false),
  variants: z.array(variantInputSchema).optional(),
});

function toNullableNumber(val: number | string | null | undefined): number | null {
  if (val === undefined || val === null || val === "") return null;
  const n = Number(val);
  return Number.isNaN(n) ? null : n;
}

export async function GET(request: Request) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:read",
    });
    const supabase = await createSupabaseServerClient();
    const { searchParams } = new URL(request.url);
    const storeId = searchParams.get("storeId");
    const categoryId = searchParams.get("categoryId");

    let query = supabase
      .from("products")
      .select(
        "id, store_id, category_id, name_ar, name_fr, slug, description_ar, description_fr, sku, barcode, regular_price_dzd, promo_price_dzd, cost_price_dzd, is_available, is_featured, created_at, stores(name), product_categories(name_ar, name_fr), product_images(id, storage_path, is_primary, sort_order), product_variants(id, sku, barcode, attributes, price_override_dzd, is_available, created_at)"
      )
      .eq("merchant_id", tenant.merchantId)
      .order("created_at", { ascending: false });

    if (storeId) query = query.eq("store_id", storeId);
    if (categoryId) query = query.eq("category_id", categoryId);

    const { data: products, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ products: products ?? [] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load products" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:write",
    });
    const body = await request.json();
    const parsed = createProductSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const promoPrice = toNullableNumber(data.promoPriceDzd);
    if (promoPrice !== null && promoPrice > data.regularPriceDzd) {
      return NextResponse.json(
        { error: "Promotional price cannot exceed regular price" },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    await assertStoreBelongsToMerchant(supabase, data.storeId, tenant.merchantId);

    const { data: product, error: productError } = await supabase
      .from("products")
      .insert({
        merchant_id: tenant.merchantId,
        store_id: data.storeId,
        category_id: data.categoryId || null,
        name_ar: data.nameAr,
        name_fr: data.nameFr || null,
        slug: slugify(data.nameFr || data.nameAr, "product"),
        description_ar: data.descriptionAr || null,
        description_fr: data.descriptionFr || null,
        sku: data.sku || null,
        barcode: data.barcode || null,
        regular_price_dzd: data.regularPriceDzd,
        promo_price_dzd: promoPrice,
        cost_price_dzd: toNullableNumber(data.costPriceDzd),
        is_available: data.isAvailable,
        is_featured: data.isFeatured,
      })
      .select("id")
      .single();

    if (productError || !product) {
      return NextResponse.json(
        { error: productError?.message ?? "Failed to create product" },
        { status: 500 }
      );
    }

    if (data.variants && data.variants.length > 0) {
      const variantRows = data.variants.map((v) => ({
        merchant_id: tenant.merchantId,
        product_id: product.id,
        sku: v.sku,
        barcode: v.barcode || null,
        attributes: v.attributes,
        price_override_dzd: toNullableNumber(v.priceOverrideDzd),
        is_available: v.isAvailable,
      }));

      const { error: variantError } = await supabase
        .from("product_variants")
        .insert(variantRows);

      if (variantError) {
        return NextResponse.json(
          { error: `Product created, but variants failed: ${variantError.message}` },
          { status: 400 }
        );
      }
    }

    await supabase.from("activity_logs").insert({
      merchant_id: tenant.merchantId,
      actor_user_id: tenant.userId,
      action: "product.created",
      resource_type: "product",
      resource_id: product.id,
      metadata: { name_ar: data.nameAr, price: data.regularPriceDzd },
    });

    const { data: fullProduct } = await supabase
      .from("products")
      .select(
        "id, store_id, category_id, name_ar, name_fr, slug, description_ar, description_fr, sku, barcode, regular_price_dzd, promo_price_dzd, cost_price_dzd, is_available, is_featured, created_at, stores(name), product_categories(name_ar, name_fr), product_images(id, storage_path, is_primary, sort_order), product_variants(id, sku, barcode, attributes, price_override_dzd, is_available, created_at)"
      )
      .eq("id", product.id)
      .single();

    return NextResponse.json({ product: fullProduct }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create product" },
      { status: 500 }
    );
  }
}
