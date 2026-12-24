import { NextResponse } from "next/server";
import { z } from "zod";
import {
  assertStoreBelongsToMerchant,
  AuthorizationError,
  requireTenantContext,
} from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updateCategorySchema = z.object({
  nameAr: z.string().trim().min(1).max(120).optional(),
  nameFr: z.string().trim().max(120).nullable().optional(),
  storeId: z.string().uuid().nullable().optional().or(z.literal("")),
  sortOrder: z.coerce.number().int().min(0).max(9999).optional(),
});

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
    const parsed = updateCategorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {};
    if (parsed.data.nameAr !== undefined) updatePayload.name_ar = parsed.data.nameAr;
    if (parsed.data.nameFr !== undefined) updatePayload.name_fr = parsed.data.nameFr || null;
    if (parsed.data.storeId !== undefined) updatePayload.store_id = parsed.data.storeId || null;
    if (parsed.data.sortOrder !== undefined) updatePayload.sort_order = parsed.data.sortOrder;

    const supabase = await createSupabaseServerClient();
    if (parsed.data.storeId) {
      await assertStoreBelongsToMerchant(
        supabase,
        parsed.data.storeId,
        tenant.merchantId
      );
    }
    const { data: category, error } = await supabase
      .from("product_categories")
      .update(updatePayload)
      .eq("id", id)
      .eq("merchant_id", tenant.merchantId)
      .select("id, store_id, parent_id, name_ar, name_fr, slug, sort_order, created_at, stores(name)")
      .single();

    if (error || !category) {
      return NextResponse.json(
        { error: error?.message ?? "Category not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ category });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update category" },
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

    const { error } = await supabase
      .from("product_categories")
      .delete()
      .eq("id", id)
      .eq("merchant_id", tenant.merchantId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete category" },
      { status: 500 }
    );
  }
}
