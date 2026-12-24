import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const createVariantSchema = z.object({
  sku: z.string().trim().min(1).max(80),
  barcode: z.string().trim().max(80).optional().or(z.literal("")),
  attributes: z.record(z.string(), z.string()).default({}),
  priceOverrideDzd: z
    .union([z.coerce.number().min(0), z.literal(""), z.null()])
    .optional(),
  isAvailable: z.boolean().default(true),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "products:write",
    });
    const { id: productId } = await context.params;
    const body = await request.json();
    const parsed = createVariantSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: product } = await supabase
      .from("products")
      .select("id")
      .eq("id", productId)
      .eq("merchant_id", tenant.merchantId)
      .single();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const priceOverride =
      parsed.data.priceOverrideDzd === "" ||
      parsed.data.priceOverrideDzd === null ||
      parsed.data.priceOverrideDzd === undefined
        ? null
        : Number(parsed.data.priceOverrideDzd);

    const { data: variant, error } = await supabase
      .from("product_variants")
      .insert({
        merchant_id: tenant.merchantId,
        product_id: productId,
        sku: parsed.data.sku,
        barcode: parsed.data.barcode || null,
        attributes: parsed.data.attributes,
        price_override_dzd: priceOverride,
        is_available: parsed.data.isAvailable,
      })
      .select("id, sku, barcode, attributes, price_override_dzd, is_available, created_at")
      .single();

    if (error || !variant) {
      return NextResponse.json(
        { error: error?.message ?? "Failed to create variant" },
        { status: 400 }
      );
    }

    return NextResponse.json({ variant }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create variant" },
      { status: 500 }
    );
  }
}
