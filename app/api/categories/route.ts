import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertStoreBelongsToMerchant,
  AuthorizationError,
  requireTenantContext,
} from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { slugify } from "@/lib/commercial/helpers";

const createCategorySchema = z.object({
  nameAr: z.string().trim().min(1).max(120),
  nameFr: z.string().trim().max(120).optional().or(z.literal("")),
  storeId: z.string().uuid().nullable().optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
});

export async function GET() {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:read",
    });
    const supabase = await createSupabaseServerClient();

    const { data: categories, error } = await supabase
      .from("product_categories")
      .select("id, store_id, parent_id, name_ar, name_fr, slug, sort_order, created_at, stores(name)")
      .eq("merchant_id", tenant.merchantId)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ categories: categories ?? [] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load categories" },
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
    const parsed = createCategorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { nameAr, nameFr, storeId, sortOrder } = parsed.data;
    const supabase = await createSupabaseServerClient();
    if (storeId) {
      await assertStoreBelongsToMerchant(supabase, storeId, tenant.merchantId);
    }

    const { data: category, error } = await supabase
      .from("product_categories")
      .insert({
        merchant_id: tenant.merchantId,
        store_id: storeId || null,
        name_ar: nameAr,
        name_fr: nameFr || null,
        slug: slugify(nameFr || nameAr, "category"),
        sort_order: sortOrder,
      })
      .select("id, store_id, parent_id, name_ar, name_fr, slug, sort_order, created_at, stores(name)")
      .single();

    if (error || !category) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create category" },
        { status: 500 }
      );
    }

    await supabase.from("activity_logs").insert({
      merchant_id: tenant.merchantId,
      actor_user_id: tenant.userId,
      action: "category.created",
      resource_type: "product_category",
      resource_id: category.id,
      metadata: { name_ar: category.name_ar },
    });

    return NextResponse.json({ category }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create category" },
      { status: 500 }
    );
  }
}
