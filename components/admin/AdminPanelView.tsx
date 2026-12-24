"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  Building2,
  CreditCard,
  CheckCircle2,
  Ban,
  ArrowRight,
} from "lucide-react";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";
import { formatDzd } from "@/lib/commercial/helpers";

interface PlanItem {
  id: string;
  code: string;
  name_ar: string;
  name_fr: string;
  name_en: string;
  monthly_price_dzd: number;
  annual_price_dzd: number;
  max_stores: number;
  max_products: number;
  max_monthly_orders: number;
}

interface SubItem {
  id: string;
  plan_id: string;
  status: string;
  billing_cycle: string;
  current_period_end: string;
  subscription_plans?:
    | { code: string; name_ar: string; monthly_price_dzd: number }
    | { code: string; name_ar: string; monthly_price_dzd: number }[]
    | null;
}

interface MerchantRow {
  id: string;
  business_name: string;
  slug: string;
  status: "pending_verification" | "active" | "suspended";
  contact_email: string;
  contact_phone: string | null;
  created_at: string;
  subscriptions?: SubItem[];
}

export function AdminPanelView({ adminEmail }: { adminEmail: string }) {
  const { locale } = useI18n();
  const [merchants, setMerchants] = useState<MerchantRow[]>([]);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedPlans, setSelectedPlans] = useState<Record<string, string>>({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/merchants");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load admin data");
      setMerchants(data.merchants ?? []);
      setPlans(data.plans ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function toggleStatus(m: MerchantRow) {
    setBusyId(m.id);
    setError(null);
    try {
      const nextStatus = m.status === "active" ? "suspended" : "active";
      const res = await fetch("/api/admin/merchants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ merchantId: m.id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Update failed");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusyId(null);
    }
  }

  async function activatePlan(merchantId: string) {
    const planId = selectedPlans[merchantId] || plans[0]?.id;
    if (!planId) return;
    setBusyId(merchantId);
    setError(null);
    try {
      const res = await fetch("/api/admin/merchants", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId,
          planId,
          billingCycle: "monthly",
          status: "active",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Activation failed");
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusyId(null);
    }
  }

  function getActiveSub(m: MerchantRow) {
    return (m.subscriptions ?? []).find((s) => s.status === "active");
  }

  function getSubPlanPrice(sub?: SubItem) {
    if (!sub?.subscription_plans) return 0;
    const rel = Array.isArray(sub.subscription_plans)
      ? sub.subscription_plans[0]
      : sub.subscription_plans;
    return Number(rel?.monthly_price_dzd ?? 0);
  }

  function getSubPlanName(sub?: SubItem) {
    if (!sub?.subscription_plans) return null;
    const rel = Array.isArray(sub.subscription_plans)
      ? sub.subscription_plans[0]
      : sub.subscription_plans;
    return rel?.name_ar ?? rel?.code ?? null;
  }

  const totalMerchants = merchants.length;
  const activeMerchants = merchants.filter((m) => m.status === "active").length;
  const mrr = merchants.reduce(
    (sum, m) => sum + getSubPlanPrice(getActiveSub(m)),
    0
  );

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <WaslLogo size="sm" />
            <Badge variant="danger">
              <ShieldAlert className="h-3.5 w-3.5" />
              Super Admin
            </Badge>
          </div>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/dashboard">
              <Button size="sm" variant="outline">
                {locale === "ar" ? "لوحة التاجر" : "Merchant Dashboard"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">
            {locale === "ar"
              ? "لوحة مدير المنصة (Super Admin)"
              : locale === "fr"
                ? "Console Super Admin Plateforme"
                : "Platform Super Admin Console"}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {adminEmail} •{" "}
            {locale === "ar"
              ? "إدارة التجار وتفعيل اشتراكات الباقات (BaridiMob / CCP)"
              : "Manage merchants & activate SaaS plans"}
          </p>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-ink-muted">
                {locale === "ar" ? "إجمالي التجار" : "Total Merchants"}
              </p>
              <p className="mt-2 text-3xl font-bold text-ink">{totalMerchants}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-ink-muted">
                {locale === "ar" ? "التجار النشطون" : "Active Merchants"}
              </p>
              <p className="mt-2 text-3xl font-bold text-brand">
                {activeMerchants}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-ink-muted">
                {locale === "ar" ? "الدخل الشهري المتكرر (MRR)" : "Estimated MRR"}
              </p>
              <p className="mt-2 text-3xl font-bold text-ink">
                {formatDzd(mrr)}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Subscription Plans */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-brand" />
              {locale === "ar" ? "باقات الاشتراك (دج)" : "Subscription Plans (DZD)"}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-xl border border-border bg-surface-subtle/50 p-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-ink">{plan.name_ar}</h3>
                  <Badge variant="brand">{plan.code}</Badge>
                </div>
                <p className="mt-2 text-xl font-bold text-brand">
                  {formatDzd(plan.monthly_price_dzd)}
                  <span className="text-xs font-normal text-ink-muted"> / mo</span>
                </p>
                <p className="mt-2 text-xs text-ink-muted">
                  Stores: {plan.max_stores} • Products: {plan.max_products} • Orders/mo:{" "}
                  {plan.max_monthly_orders}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Merchants List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-brand" />
              {locale === "ar" ? "المؤسسات والتجار المسجلون" : "Registered Merchants"}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-6 text-sm text-ink-muted">Loading...</div>
            ) : (
              <div className="divide-y divide-border">
                {merchants.map((m) => {
                  const activeSub = getActiveSub(m);
                  const activePlanName = getSubPlanName(activeSub);
                  return (
                    <div
                      key={m.id}
                      className="flex flex-col gap-3 px-6 py-4 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-ink">
                            {m.business_name}
                          </span>
                          <Badge
                            variant={
                              m.status === "active"
                                ? "brand"
                                : m.status === "suspended"
                                  ? "danger"
                                  : "amber"
                            }
                          >
                            {m.status}
                          </Badge>
                          {activePlanName ? (
                            <Badge variant="sky">{activePlanName}</Badge>
                          ) : (
                            <Badge variant="neutral">
                              {locale === "ar" ? "بدون اشتراك" : "No active plan"}
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-ink-muted">
                          {m.contact_email}{" "}
                          {m.contact_phone ? `• ${m.contact_phone}` : ""} • /
                          {m.slug}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={selectedPlans[m.id] ?? activeSub?.plan_id ?? plans[0]?.id ?? ""}
                          onChange={(e) =>
                            setSelectedPlans((prev) => ({
                              ...prev,
                              [m.id]: e.target.value,
                            }))
                          }
                          className="h-9 rounded-lg border border-border-strong bg-surface px-2.5 text-xs text-ink"
                        >
                          {plans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name_ar} ({formatDzd(p.monthly_price_dzd)})
                            </option>
                          ))}
                        </select>

                        <Button
                          size="sm"
                          onClick={() => activatePlan(m.id)}
                          isLoading={busyId === m.id}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {locale === "ar" ? "تفعيل 30 يوم" : "Activate 30d"}
                        </Button>

                        <Button
                          size="sm"
                          variant={m.status === "active" ? "outline" : "secondary"}
                          onClick={() => toggleStatus(m)}
                          disabled={busyId === m.id}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {m.status === "active"
                            ? locale === "ar"
                              ? "تعليق"
                              : "Suspend"
                            : locale === "ar"
                              ? "تفعيل"
                              : "Activate"}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
