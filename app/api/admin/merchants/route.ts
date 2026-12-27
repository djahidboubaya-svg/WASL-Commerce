import { NextResponse } from "next/server";
import { z } from "zod";
import { requirePlatformAdmin } from "@/lib/auth/admin";
import { AuthorizationError } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const updateMerchantAdminSchema = z.object({
  merchantId: z.string().uuid(),
  status: z.enum(["pending_verification", "active", "suspended"]).optional(),
  planId: z.string().uuid().optional(),
  billingCycle: z.enum(["monthly", "annual"]).default("monthly"),
});

export async function GET() {
  try {
    await requirePlatformAdmin();
    const supabase = await createSupabaseServerClient();

    const [merchantsRes, plansRes] = await Promise.all([
      supabase
        .from("merchants")
        .select(
          "id, business_name, slug, status, contact_email, contact_phone, created_at, subscriptions(id, plan_id, status, billing_cycle, current_period_end, subscription_plans(code, name_ar, name_fr, name_en, monthly_price_dzd, annual_price_dzd))"
        )
        .order("created_at", { ascending: false }),
      supabase
        .from("subscription_plans")
        .select("*")
        .order("monthly_price_dzd", { ascending: true }),
    ]);

    if (merchantsRes.error) {
      return NextResponse.json({ error: merchantsRes.error.message }, { status: 500 });
    }

    return NextResponse.json({
      merchants: merchantsRes.data ?? [],
      plans: plansRes.data ?? [],
    });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Admin error" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requirePlatformAdmin();
    const body = await request.json();
    const parsed = updateMerchantAdminSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
        { status: 400 }
      );
    }

    const { merchantId, status, planId, billingCycle } = parsed.data;
    const supabase = await createSupabaseServerClient();

    if (status) {
      const { error } = await supabase
        .from("merchants")
        .update({ status })
        .eq("id", merchantId);
      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 });
      }
    }

    if (planId) {
      const periodEnd = new Date();
      periodEnd.setDate(
        periodEnd.getDate() + (billingCycle === "annual" ? 365 : 30)
      );

      // Cancel previous active subscriptions for this merchant
      await supabase
        .from("subscriptions")
        .update({ status: "cancelled" })
        .eq("merchant_id", merchantId)
        .in("status", ["active", "trialing"]);

      const { error: subError } = await supabase.from("subscriptions").insert({
        merchant_id: merchantId,
        plan_id: planId,
        status: "active",
        billing_cycle: billingCycle,
        current_period_start: new Date().toISOString(),
        current_period_end: periodEnd.toISOString(),
      });

      if (subError) {
        return NextResponse.json({ error: subError.message }, { status: 500 });
      }

      await supabase.from("activity_logs").insert({
        merchant_id: merchantId,
        actor_user_id: admin.userId,
        action: "subscription.activated",
        resource_type: "subscription",
        metadata: { plan_id: planId, billing_cycle: billingCycle },
      });
    }

    return NextResponse.json({ updated: true });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update merchant" },
      { status: 500 }
    );
  }
}
