import React from "react";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import {
  LandingPageView,
  type PublicSubscriptionPlan,
} from "@/components/landing/LandingPageView";

export const revalidate = 300;

const FALLBACK_PLANS: PublicSubscriptionPlan[] = [
  {
    id: "fallback-starter",
    code: "starter",
    name_ar: "البداية",
    name_fr: "Starter",
    name_en: "Starter",
    monthly_price_dzd: 2900,
    annual_price_dzd: 29000,
    max_stores: 1,
    max_products: 150,
    max_monthly_orders: 500,
  },
  {
    id: "fallback-business",
    code: "business",
    name_ar: "الأعمال",
    name_fr: "Business",
    name_en: "Business",
    monthly_price_dzd: 6900,
    annual_price_dzd: 69000,
    max_stores: 3,
    max_products: 2000,
    max_monthly_orders: 5000,
  },
  {
    id: "fallback-enterprise",
    code: "enterprise",
    name_ar: "المؤسسات",
    name_fr: "Enterprise",
    name_en: "Enterprise",
    monthly_price_dzd: 14900,
    annual_price_dzd: 149000,
    max_stores: 20,
    max_products: 50000,
    max_monthly_orders: 100000,
  },
];

async function getPublicPlans(): Promise<PublicSubscriptionPlan[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key || url.includes("YOUR-WASL-COMMERCE-PROJECT")) {
    return FALLBACK_PLANS;
  }

  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase
      .from("subscription_plans")
      .select(
        "id, code, name_ar, name_fr, name_en, monthly_price_dzd, annual_price_dzd, max_stores, max_products, max_monthly_orders"
      )
      .order("monthly_price_dzd", { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_PLANS;
    }

    return data.map((p) => ({
      id: p.id,
      code: p.code,
      name_ar: p.name_ar,
      name_fr: p.name_fr,
      name_en: p.name_en,
      monthly_price_dzd: Number(p.monthly_price_dzd ?? 0),
      annual_price_dzd: Number(p.annual_price_dzd ?? 0),
      max_stores: Number(p.max_stores ?? 1),
      max_products: Number(p.max_products ?? 100),
      max_monthly_orders: Number(p.max_monthly_orders ?? 300),
    }));
  } catch {
    return FALLBACK_PLANS;
  }
}

export default async function HomePage() {
  const plans = await getPublicPlans();
  return <LandingPageView plans={plans} />;
}
