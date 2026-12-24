import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updateVariantSchema = z.object({
  sku: z.string().trim().min(1).max(80).optional(),
  barcode: z.string().trim().max(80).nullable().optional(),
  attributes: z.record(z.string(), z.string()).optional(),
  priceOverrideDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
  isAvailable: z.boolean().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string; variantId: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:write",
    });
    const { id: productId, variantId } = await context.params;
    const body = await request.json();
    const parsed = updateVariantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const updatePayload: Record<string, unknown> = {};
    if (parsed.data.sku !== undefined) updatePayload.sku = parsed.data.sku;
    if (parsed.data.barcode !== undefined)
      updatePayload.barcode = parsed.data.barcode || null;
    if (parsed.data.attributes !== undefined)
      updatePayload.attributes = parsed.data.attributes;
    if (parsed.data.priceOverrideDzd !== undefined) {
      updatePayload.price_override_dzd =
        parsed.data.priceOverrideDzd === "" || parsed.data.priceOverrideDzd === null
          ? null
          : Number(parsed.data.priceOverrideDzd);
    }
    if (parsed.data.isAvailable !== undefined)
      updatePayload.is_available = parsed.data.isAvailable;

    const supabase = await createSupabaseServerClient();
    const { data: variant, error } = await supabase
      .from("product_variants")
      .update(updatePayload)
      .eq("id", variantId)
      .eq("product_id", productId)
      .eq("merchant_id", tenant.merchantId)
      .select("id, sku, barcode, attributes, price_override_dzd, is_available, created_at")
      .single();

    if (error || !variant) {
      return NextResponse.json(
        { error: error?.message ?? "Variant not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ variant });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update variant" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; variantId: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:write",
    });
    const { id: productId, variantId } = await context.params;
    const supabase = await createSupabaseServerClient();

    const { error } = await supabase
      .from("product_variants")
      .delete()
      .eq("id", variantId)
      .eq("product_id", productId)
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
      { error: err instanceof Error ? err.message : "Failed to delete variant" },
      { status: 500 }
    );
  }
}
