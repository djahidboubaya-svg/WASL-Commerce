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
  ArrowLeft,
  RefreshCw,
  Eye,
  EyeOff,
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
    | {
        code: string;
        name_ar: string;
        name_fr?: string;
        name_en?: string;
        monthly_price_dzd: number;
      }
    | {
        code: string;
        name_ar: string;
        name_fr?: string;
        name_en?: string;
        monthly_price_dzd: number;
      }[]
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
  const { locale, dir } = useI18n();
  const [merchants, setMerchants] = useState<MerchantRow[]>([]);
  const [plans, setPlans] = useState<PlanItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selectedPlans, setSelectedPlans] = useState<Record<string, string>>({});
  const [revealContacts, setRevealContacts] = useState(false);

  function maskEmail(email: string): string {
    const [local, domain] = email.split("@");
    if (!domain) return "***";
    const visible = local.slice(0, 2);
    return `${visible}***@${domain}`;
  }

  function maskPhone(phone: string): string {
    const clean = phone.trim();
    if (clean.length <= 4) return "****";
    return `${clean.slice(0, 3)}****${clean.slice(-2)}`;
  }

  const ArrowIcon = dir === "rtl" ? ArrowLeft : ArrowRight;
  const numLocale =
    locale === "ar" ? "ar-DZ" : locale === "fr" ? "fr-DZ" : "en-US";

  const t = {
    ar: {
      badge: "مدير المنصة",
      merchantDashboard: "لوحة التاجر",
      title: "لوحة مدير المنصة",
      subtitle: "إدارة التجار وتفعيل اشتراكات الباقات (BaridiMob / CCP)",
      retry: "إعادة المحاولة",
      totalMerchants: "إجمالي التجار",
      activeMerchants: "التجار النشطون",
      mrr: "الدخل الشهري المتكرر (MRR)",
      plansTitle: "باقات الاشتراك (دج)",
      perMonth: "/ شهر",
      stores: "المتاجر",
      products: "المنتجات",
      ordersMo: "الطلبات/شهر",
      merchantsTitle: "المؤسسات والتجار المسجلون",
      noMerchants: "لا يوجد تجار مسجلون بعد.",
      noPlan: "بدون اشتراك",
      selectPlanAria: "اختيار باقة الاشتراك",
      activate30d: "تفعيل 30 يوم",
      suspend: "تعليق",
      activate: "تفعيل",
      confirmSuspend: (name: string) =>
        `هل أنت متأكد من تعليق حساب التاجر «${name}»؟ لن يتمكن من إدارة متاجره حتى إعادة التفعيل.`,
      statuses: {
        active: "نشط",
        suspended: "معلّق",
        pending_verification: "بانتظار التحقق",
      },
    },
    fr: {
      badge: "Super Admin",
      merchantDashboard: "Tableau Marchand",
      title: "Console Super Admin Plateforme",
      subtitle: "Gérer les marchands et activer les abonnements (BaridiMob / CCP)",
      retry: "Réessayer",
      totalMerchants: "Total Marchands",
      activeMerchants: "Marchands Actifs",
      mrr: "Revenu mensuel récurrent (MRR)",
      plansTitle: "Offres d'abonnement (DZD)",
      perMonth: "/ mois",
      stores: "Boutiques",
      products: "Produits",
      ordersMo: "Commandes/mois",
      merchantsTitle: "Entreprises & Marchands inscrits",
      noMerchants: "Aucun marchand inscrit pour le moment.",
      noPlan: "Sans abonnement",
      selectPlanAria: "Choisir une offre",
      activate30d: "Activer 30 j",
      suspend: "Suspendre",
      activate: "Activer",
      confirmSuspend: (name: string) =>
        `Confirmez-vous la suspension du marchand « ${name} » ?`,
      statuses: {
        active: "Actif",
        suspended: "Suspendu",
        pending_verification: "En attente",
      },
    },
    en: {
      badge: "Super Admin",
      merchantDashboard: "Merchant Dashboard",
      title: "Platform Super Admin Console",
      subtitle: "Manage merchants & activate SaaS plans (BaridiMob / CCP)",
      retry: "Retry",
      totalMerchants: "Total Merchants",
      activeMerchants: "Active Merchants",
      mrr: "Estimated MRR",
      plansTitle: "Subscription Plans (DZD)",
      perMonth: "/ mo",
      stores: "Stores",
      products: "Products",
      ordersMo: "Orders/mo",
      merchantsTitle: "Registered Merchants",
      noMerchants: "No merchants registered yet.",
      noPlan: "No active plan",
      selectPlanAria: "Select subscription plan",
      activate30d: "Activate 30d",
      suspend: "Suspend",
      activate: "Activate",
      confirmSuspend: (name: string) =>
        `Are you sure you want to suspend merchant "${name}"?`,
      statuses: {
        active: "Active",
        suspended: "Suspended",
        pending_verification: "Pending",
      },
    },
  }[locale];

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
    const nextStatus = m.status === "active" ? "suspended" : "active";
    if (
      nextStatus === "suspended" &&
      typeof window !== "undefined" &&
      !window.confirm(t.confirmSuspend(m.business_name))
    ) {
      return;
    }

    setBusyId(m.id);
    setError(null);
    try {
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

  function getPlanLabel(plan: {
    code?: string;
    name_ar?: string;
    name_fr?: string;
    name_en?: string;
  }) {
    if (locale === "ar") return plan.name_ar ?? plan.code ?? "";
    if (locale === "fr") return plan.name_fr ?? plan.name_ar ?? plan.code ?? "";
    return plan.name_en ?? plan.name_fr ?? plan.code ?? "";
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
    if (!rel) return null;
    return getPlanLabel(rel) || null;
  }

  const totalMerchants = merchants.length;
  const activeMerchants = merchants.filter((m) => m.status === "active").length;
  const mrr = merchants.reduce(
    (sum, m) => sum + getSubPlanPrice(getActiveSub(m)),
    0
  );

  return (
    <div className="min-h-screen bg-canvas overflow-x-hidden">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <WaslLogo size="sm" />
            <Badge variant="danger">
              <ShieldAlert className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.badge}</span>
            </Badge>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <Link href="/dashboard">
              <Button size="sm" variant="outline">
                {t.merchantDashboard}
                <ArrowIcon className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6">
        <div>
          <h1 className="text-2xl font-bold text-ink">{t.title}</h1>
          <p className="mt-1 text-sm text-ink-muted">
            {adminEmail} • {t.subtitle}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700"
          >
            <span>{error}</span>
            <Button size="sm" variant="outline" onClick={loadData}>
              <RefreshCw className="h-3.5 w-3.5" />
              {t.retry}
            </Button>
          </div>
        )}

        {/* KPI Cards with Skeletons */}
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-ink-muted">
                {t.totalMerchants}
              </p>
              {loading ? (
                <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-surface-subtle" />
              ) : (
                <p className="mt-2 text-3xl font-bold text-ink">
                  {totalMerchants.toLocaleString(numLocale)}
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-ink-muted">
                {t.activeMerchants}
              </p>
              {loading ? (
                <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-surface-subtle" />
              ) : (
                <p className="mt-2 text-3xl font-bold text-brand">
                  {activeMerchants.toLocaleString(numLocale)}
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-ink-muted">{t.mrr}</p>
              {loading ? (
                <div className="mt-3 h-8 w-32 animate-pulse rounded-lg bg-surface-subtle" />
              ) : (
                <p className="mt-2 text-3xl font-bold text-ink">
                  {formatDzd(mrr)}
                </p>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Subscription Plans */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-brand" />
              {t.plansTitle}
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            {loading
              ? [1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-xl border border-border bg-surface-subtle/60"
                  />
                ))
              : plans.map((plan) => (
                  <div
                    key={plan.id}
                    className="rounded-xl border border-border bg-surface-subtle/50 p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-ink">
                        {getPlanLabel(plan)}
                      </h3>
                      <Badge variant="brand">{plan.code}</Badge>
                    </div>
                    <p className="mt-2 text-xl font-bold text-brand">
                      {formatDzd(plan.monthly_price_dzd)}
                      <span className="text-xs font-normal text-ink-muted">
                        {" "}
                        {t.perMonth}
                      </span>
                    </p>
                    <p className="mt-2 text-xs text-ink-muted">
                      {t.stores}: {plan.max_stores.toLocaleString(numLocale)} •{" "}
                      {t.products}: {plan.max_products.toLocaleString(numLocale)}{" "}
                      • {t.ordersMo}:{" "}
                      {plan.max_monthly_orders.toLocaleString(numLocale)}
                    </p>
                  </div>
                ))}
          </CardContent>
        </Card>

        {/* Merchants List */}
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-brand" />
                {t.merchantsTitle}
              </CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setRevealContacts((prev) => !prev)}
              >
                {revealContacts ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                {revealContacts
                  ? locale === "ar"
                    ? "إخفاء بيانات الاتصال"
                    : locale === "fr"
                      ? "Masquer contacts"
                      : "Mask contacts"
                  : locale === "ar"
                    ? "إظهار بيانات الاتصال"
                    : locale === "fr"
                      ? "Afficher contacts"
                      : "Reveal contacts"}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="flex flex-col gap-3 p-6">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-16 animate-pulse rounded-xl bg-surface-subtle"
                  />
                ))}
              </div>
            ) : merchants.length === 0 ? (
              <div className="p-6 text-sm text-ink-muted">{t.noMerchants}</div>
            ) : (
              <div className="divide-y divide-border">
                {merchants.map((m) => {
                  const activeSub = getActiveSub(m);
                  const activePlanName = getSubPlanName(activeSub);
                  return (
                    <div
                      key={m.id}
                      className="flex flex-col gap-3 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between"
                    >
                      <div className="min-w-0">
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
                            {t.statuses[m.status] ?? m.status}
                          </Badge>
                          {activePlanName ? (
                            <Badge variant="sky">{activePlanName}</Badge>
                          ) : (
                            <Badge variant="neutral">{t.noPlan}</Badge>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs text-ink-muted">
                          {revealContacts
                            ? m.contact_email
                            : maskEmail(m.contact_email)}{" "}
                          {m.contact_phone
                            ? `• ${revealContacts ? m.contact_phone : maskPhone(m.contact_phone)}`
                            : ""}{" "}
                          • /{m.slug}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          aria-label={t.selectPlanAria}
                          value={
                            selectedPlans[m.id] ??
                            activeSub?.plan_id ??
                            plans[0]?.id ??
                            ""
                          }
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
                              {getPlanLabel(p)} ({formatDzd(p.monthly_price_dzd)})
                            </option>
                          ))}
                        </select>

                        <Button
                          size="sm"
                          onClick={() => activatePlan(m.id)}
                          isLoading={busyId === m.id}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {t.activate30d}
                        </Button>

                        <Button
                          size="sm"
                          variant={m.status === "active" ? "outline" : "secondary"}
                          onClick={() => toggleStatus(m)}
                          disabled={busyId === m.id}
                        >
                          <Ban className="h-3.5 w-3.5" />
                          {m.status === "active" ? t.suspend : t.activate}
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
