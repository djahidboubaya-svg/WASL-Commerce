import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const publicOrderSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().nullable().optional(),
  quantity: z.coerce.number().int().min(1).max(100),
  customerName: z.string().trim().min(2).max(120),
  customerPhone: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s.-]+/g, ""))
    .pipe(z.string().regex(/^(\+213|0)(5|6|7)[0-9]{8}$/, "رقم هاتف جزائري غير صالح")),
  wilayaCode: z.string().regex(/^(0[1-9]|[1-4][0-9]|5[0-8])$/),
  communeName: z.string().trim().min(2).max(120),
  deliveryAddress: z.string().trim().min(3).max(300),
  deliveryType: z.enum(["home_delivery", "office_pickup"]).default("home_delivery"),
  idempotencyKey: z.string().trim().min(8).max(120).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const body = await request.json();
    const parsed = publicOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "يرجى التحقق من بيانات الطلب (الاسم، الهاتف الجزائري، الولاية والعنوان).",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const headerKey = request.headers.get("idempotency-key")?.trim();
    const idempotencyKey = d.idempotencyKey || headerKey || null;
    const supabase = await createSupabaseServerClient();

    const { data, error } = await supabase.rpc("place_public_order", {
      p_store_slug: slug,
      p_product_id: d.productId,
      p_variant_id: d.variantId ?? null,
      p_quantity: d.quantity,
      p_customer_name: d.customerName,
      p_customer_phone: d.customerPhone,
      p_wilaya_code: d.wilayaCode,
      p_commune_name: d.communeName,
      p_delivery_address: d.deliveryAddress,
      p_delivery_type: d.deliveryType,
      p_idempotency_key: idempotencyKey,
    });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ order: data }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Order placement failed" },
      { status: 500 }
    );
  }
}
