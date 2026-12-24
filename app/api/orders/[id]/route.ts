import { NextResponse } from "next/server";
import { z } from "zod";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import {
  canTransitionOrderStatus,
  getAllowedNextOrderStatuses,
  type OrderStatus,
} from "@/lib/commercial/orders";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updateOrderSchema = z.object({
  status: z.enum([
    "new",
    "pending_confirmation",
    "confirmed",
    "preparing",
    "ready_for_shipping",
    "shipped",
    "delivered",
    "cancelled",
    "returned",
  ]),
  note: z.string().trim().max(500).optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "orders:write",
    });
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateOrderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();

    const { data: existing, error: fetchError } = await supabase
      .from("orders")
      .select("id, status")
      .eq("id", id)
      .eq("merchant_id", tenant.merchantId)
      .single();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    const currentStatus = existing.status as OrderStatus;
    const nextStatus = parsed.data.status as OrderStatus;
    if (!canTransitionOrderStatus(currentStatus, nextStatus)) {
      return NextResponse.json(
        {
          error: `Invalid order status transition from '${currentStatus}' to '${nextStatus}'.`,
          allowedNextStatuses: getAllowedNextOrderStatuses(currentStatus),
        },
        { status: 409 }
      );
    }

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: parsed.data.status,
        internal_notes: parsed.data.note ?? undefined,
      })
      .eq("id", id)
      .eq("merchant_id", tenant.merchantId);

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 500 });
    }

    await supabase.from("order_status_history").insert({
      merchant_id: tenant.merchantId,
      order_id: id,
      from_status: existing.status,
      to_status: parsed.data.status,
      note: parsed.data.note || null,
      changed_by: tenant.userId,
    });

    return NextResponse.json({ updated: true, status: parsed.data.status });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update order" },
      { status: 500 }
    );
  }
}
