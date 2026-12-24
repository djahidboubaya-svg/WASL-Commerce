import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/client";

export async function GET() {
  return NextResponse.json({
    service: "wasl-commerce",
    status: "ok",
    phase: 1,
    deliveryProviderMode: process.env.DELIVERY_PROVIDER_MODE ?? "mock",
    supabaseConfigured: isSupabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
