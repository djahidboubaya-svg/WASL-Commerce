import { NextResponse } from "next/server";
import { AuthorizationError, requireTenantContext } from "@/lib/auth/tenant";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  try {
    const tenant = await requireTenantContext({
      requiredPermission: "orders:read",
    });
    const supabase = await createSupabaseServerClient();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");

    let query = supabase
      .from("orders")
      .select(
        "id, store_id, order_number, status, payment_method, delivery_type, customer_name, customer_phone, wilaya_code, commune_name, delivery_address, subtotal_dzd, delivery_fee_dzd, total_dzd, internal_notes, created_at, stores(name), order_items(id, product_name_snapshot, sku_snapshot, quantity, unit_price_dzd, line_total_dzd)"
      )
      .eq("merchant_id", tenant.merchantId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (status) {
      query = query.eq("status", status);
    }

    const { data: orders, error } = await query;

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ orders: orders ?? [] });
  } catch (err) {
    if (err instanceof AuthorizationError) {
      return NextResponse.json({ error: err.message }, { status: err.statusCode });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load orders" },
      { status: 500 }
    );
  }
}
