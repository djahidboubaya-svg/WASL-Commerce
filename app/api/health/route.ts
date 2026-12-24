import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { createSupabasePublicClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const checkDb = searchParams.get("db") === "1";
  const supabaseConfigured = isSupabaseConfigured();

  let dbStatus: "skipped" | "ok" | "error" = "skipped";

  // Lightweight 1-row DB ping (?db=1) prevents Supabase Free Tier 7-day auto-pause
  // while plain /api/health keeps Render Free awake with zero DB load.
  if (checkDb && supabaseConfigured) {
    try {
      const supabase = createSupabasePublicClient();
      const { error } = await supabase
        .from("subscription_plans")
        .select("id")
        .limit(1);
      dbStatus = error ? "error" : "ok";
    } catch {
      dbStatus = "error";
    }
  }

  return NextResponse.json(
    {
      service: "wasl-commerce",
      status: dbStatus === "error" ? "degraded" : "ok",
      db: dbStatus,
      deliveryProviderMode: process.env.DELIVERY_PROVIDER_MODE ?? "mock",
      supabaseConfigured,
      timestamp: new Date().toISOString(),
    },
    {
      status: dbStatus === "error" ? 503 : 200,
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
