"use client";

import React from "react";
import Link from "next/link";
import {
  Store,
  FolderTree,
  Package,
  Layers,
  Plus,
  Activity,
  ArrowUpRight,
  ShoppingCart,
  Banknote,
  AlertTriangle,
  CheckCircle2,
  Circle,
  ExternalLink,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { useI18n } from "@/lib/i18n/context";
import { formatDzd } from "@/lib/commercial/helpers";

interface ActivityItem {
  id: string;
  action: string;
  resource_type: string;
  created_at: string;
  metadata: Record<string, unknown> | null;
}

interface BusinessCenterViewProps {
  merchantName: string;
  merchantId: string;
  role: string;
  stats: {
    storesTotal: number;
    storesActive: number;
    categoriesTotal: number;
    productsTotal: number;
    productsAvailable: number;
    variantsTotal: number;
    ordersTotal: number;
    ordersNew: number;
    confirmedRevenueDzd: number;
    lowStockCount: number;
    deliveryZonesTotal?: number;
    primaryStoreSlug?: string | null;
  };
  recentActivity: ActivityItem[];
}

export function BusinessCenterView({
  merchantName,
  stats,
  recentActivity,
}: BusinessCenterViewProps) {
  const { locale } = useI18n();

  const t = {
    ar: {
      subtitle: "نظرة عامة فورية على متاجرك، فئاتك، ومنتجاتك المعزولة بالكامل.",
      stores: "المتاجر",
      activeStores: "نشط",
      categories: "الفئات",
      products: "المنتجات",
      available: "متوفر",
      variants: "المتغيرات",
      orders: "الطلبات",
      pendingOrders: "بانتظار التأكيد",
      revenue: "الإيرادات المؤكدة",
      lowStock: "تنبيهات المخزون",
      lowStockSub: "منتج تحت الحد الأدنى",
      quickActions: "إجراءات سريعة",
      newStore: "إنشاء متجر جديد",
      newCategory: "إضافة فئة",
      newProduct: "إضافة منتج",
      recentActivity: "آخر الأنشطة",
      noActivity: "لا توجد أنشطة مسجلة بعد.",
      manage: "إدارة",
    },
    fr: {
      subtitle: "Vue en temps réel de vos boutiques, catégories et catalogue produits.",
      stores: "Boutiques",
      activeStores: "actives",
      categories: "Catégories",
      products: "Produits",
      available: "disponibles",
      variants: "Variantes",
      orders: "Commandes",
      pendingOrders: "à confirmer",
      revenue: "CA confirmé (COD)",
      lowStock: "Stock bas",
      lowStockSub: "articles sous le seuil",
      quickActions: "Actions rapides",
      newStore: "Créer une boutique",
      newCategory: "Ajouter une catégorie",
      newProduct: "Ajouter un produit",
      recentActivity: "Activité récente",
      noActivity: "Aucune activité enregistrée.",
      manage: "Gérer",
    },
    en: {
      subtitle: "Real-time overview of your isolated stores, categories, and product catalog.",
      stores: "Stores",
      activeStores: "active",
      categories: "Categories",
      products: "Products",
      available: "available",
      variants: "Variants",
      orders: "Orders",
      pendingOrders: "to confirm",
      revenue: "Confirmed COD Revenue",
      lowStock: "Low Stock Alerts",
      lowStockSub: "items below threshold",
      quickActions: "Quick Actions",
      newStore: "Create Store",
      newCategory: "Add Category",
      newProduct: "Add Product",
      recentActivity: "Recent Activity",
      noActivity: "No activity recorded yet.",
      manage: "Manage",
    },
  }[locale];

  const kpis = [
    {
      label: t.orders,
      value: stats.ordersTotal,
      sub: `${stats.ordersNew} ${t.pendingOrders}`,
      icon: ShoppingCart,
      href: "/dashboard/orders",
    },
    {
      label: t.revenue,
      value: formatDzd(stats.confirmedRevenueDzd),
      sub: t.manage,
      icon: Banknote,
      href: "/dashboard/orders",
    },
    {
      label: t.lowStock,
      value: stats.lowStockCount,
      sub: t.lowStockSub,
      icon: AlertTriangle,
      href: "/dashboard/inventory",
    },
    {
      label: t.stores,
      value: stats.storesTotal,
      sub: `${stats.storesActive} ${t.activeStores}`,
      icon: Store,
      href: "/dashboard/stores",
    },
    {
      label: t.products,
      value: stats.productsTotal,
      sub: `${stats.productsAvailable} ${t.available}`,
      icon: Package,
      href: "/dashboard/products",
    },
    {
      label: t.categories,
      value: stats.categoriesTotal,
      sub: t.manage,
      icon: FolderTree,
      href: "/dashboard/categories",
    },
    {
      label: t.variants,
      value: stats.variantsTotal,
      sub: t.manage,
      icon: Layers,
      href: "/dashboard/products",
    },
  ];

  const onboardingSteps = [
    {
      done: stats.storesTotal > 0,
      label:
        locale === "ar"
          ? "1. أنشئ متجرك الأول"
          : locale === "fr"
            ? "1. Créer votre première boutique"
            : "1. Create your first store",
      href: "/dashboard/stores",
    },
    {
      done: stats.categoriesTotal > 0,
      label:
        locale === "ar"
          ? "2. أضف فئة لمنتجاتك"
          : locale === "fr"
            ? "2. Ajouter une catégorie"
            : "2. Add a product category",
      href: "/dashboard/categories",
    },
    {
      done: stats.productsTotal > 0,
      label:
        locale === "ar"
          ? "3. أضف أول منتج مع السعر والصورة"
          : locale === "fr"
            ? "3. Ajouter votre premier produit"
            : "3. Add your first product",
      href: "/dashboard/products",
    },
    {
      done: (stats.deliveryZonesTotal ?? 0) > 0,
      label:
        locale === "ar"
          ? "4. اضبط أسعار التوصيل للـ 58 ولاية"
          : locale === "fr"
            ? "4. Configurer les tarifs 58 wilayas"
            : "4. Configure 58-wilaya delivery rates",
      href: "/dashboard/delivery",
    },
    {
      done: Boolean(stats.primaryStoreSlug) && stats.productsTotal > 0,
      label:
        locale === "ar"
          ? "5. افتح وشارك رابط متجرك العام"
          : locale === "fr"
            ? "5. Ouvrir et partager votre boutique"
            : "5. Preview & share your public storefront",
      href: stats.primaryStoreSlug ? `/s/${stats.primaryStoreSlug}` : "/dashboard/stores",
      external: Boolean(stats.primaryStoreSlug),
    },
  ];
  const completedSteps = onboardingSteps.filter((s) => s.done).length;
  const progressPercent = Math.round(
    (completedSteps / onboardingSteps.length) * 100
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-ink">{merchantName}</h1>
          <p className="mt-1 text-sm text-ink-muted">{t.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {stats.primaryStoreSlug && (
            <Link
              href={`/s/${stats.primaryStoreSlug}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button size="sm" variant="secondary">
                <ExternalLink className="h-4 w-4" />
                {locale === "ar"
                  ? "معاينة المتجر"
                  : locale === "fr"
                    ? "Voir la boutique"
                    : "View Storefront"}
              </Button>
            </Link>
          )}
          <Link href="/dashboard/stores">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              {t.newStore}
            </Button>
          </Link>
          <Link href="/dashboard/products">
            <Button size="sm" variant="outline">
              <Plus className="h-4 w-4" />
              {t.newProduct}
            </Button>
          </Link>
        </div>
      </div>

      {/* Onboarding Checklist */}
      {completedSteps < onboardingSteps.length && (
        <Card className="border-brand/30 bg-surface">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle>
                {locale === "ar"
                  ? "مساعد إطلاق متجرك"
                  : locale === "fr"
                    ? "Guide de lancement de votre boutique"
                    : "Store Launch Checklist"}
              </CardTitle>
              <Badge variant="brand">
                {progressPercent}% ({completedSteps}/{onboardingSteps.length})
              </Badge>
            </div>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
              <div
                className="h-full rounded-full bg-brand transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </CardHeader>
          <CardContent className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
            {onboardingSteps.map((step) => (
              <Link
                key={step.label}
                href={step.href}
                target={step.external ? "_blank" : undefined}
                rel={step.external ? "noopener noreferrer" : undefined}
                className={`flex items-start gap-2 rounded-xl border p-3 text-xs font-medium transition-colors ${
                  step.done
                    ? "border-emerald-200 bg-emerald-50/60 text-emerald-800"
                    : "border-border bg-surface-subtle/40 text-ink hover:border-brand/40"
                }`}
              >
                {step.done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                ) : (
                  <Circle className="mt-0.5 h-4 w-4 shrink-0 text-ink-subtle" />
                )}
                <span>{step.label}</span>
              </Link>
            ))}
          </CardContent>
        </Card>
      )}

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href} className="group">
              <Card className="transition-all group-hover:border-brand/40 group-hover:shadow-md">
                <CardContent className="flex items-start justify-between p-5">
                  <div>
                    <p className="text-xs font-medium text-ink-muted">
                      {kpi.label}
                    </p>
                    <p className="mt-2 text-3xl font-bold text-ink">
                      {kpi.value}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-brand">
                      {kpi.sub}
                      <ArrowUpRight className="h-3 w-3" />
                    </p>
                  </div>
                  <div className="rounded-xl bg-brand-soft p-2.5 text-brand">
                    <Icon className="h-5 w-5" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Quick Actions & Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t.quickActions}</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Link
              href="/dashboard/stores"
              className="flex items-center justify-between rounded-xl border border-border p-4 transition-colors hover:border-brand/40 hover:bg-surface-subtle"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-brand-soft p-2 text-brand">
                  <Store className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{t.newStore}</p>
                  <p className="text-xs text-ink-muted">
                    {locale === "ar"
                      ? "أنشئ متجراً مستقلاً مع إعدادات الدفع عند الاستلام (COD)"
                      : locale === "fr"
                        ? "Créez une boutique indépendante avec paiement à la livraison (COD)"
                        : "Create an independent storefront with COD settings"}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-subtle" />
            </Link>

            <Link
              href="/dashboard/categories"
              className="flex items-center justify-between rounded-xl border border-border p-4 transition-colors hover:border-brand/40 hover:bg-surface-subtle"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-sky-50 p-2 text-sky-700">
                  <FolderTree className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{t.newCategory}</p>
                  <p className="text-xs text-ink-muted">
                    {locale === "ar"
                      ? "نظّم منتجاتك في فئات بالعربية والفرنسية"
                      : locale === "fr"
                        ? "Organisez votre catalogue par catégories AR / FR"
                        : "Organize your catalog with bilingual AR / FR categories"}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-subtle" />
            </Link>

            <Link
              href="/dashboard/products"
              className="flex items-center justify-between rounded-xl border border-border p-4 transition-colors hover:border-brand/40 hover:bg-surface-subtle"
            >
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-amber-50 p-2 text-amber-800">
                  <Package className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-ink">{t.newProduct}</p>
                  <p className="text-xs text-ink-muted">
                    {locale === "ar"
                      ? "أضف المنتجات مع الأسعار بالدينار الجزائري والمتغيرات (المقاس، اللون...)"
                      : locale === "fr"
                        ? "Ajoutez vos produits en DZD avec leurs variantes (taille, couleur...)"
                        : "Add DZD-priced products with SKU & variants (size, color...)"}
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-ink-subtle" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-brand" />
              {t.recentActivity}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentActivity.length === 0 ? (
              <p className="text-sm text-ink-muted">{t.noActivity}</p>
            ) : (
              <ul className="divide-y divide-border">
                {recentActivity.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
                  >
                    <div>
                      <Badge variant="neutral" className="font-mono text-[11px]">
                        {item.action}
                      </Badge>
                      <p className="mt-1 text-xs text-ink-muted">
                        {item.resource_type}
                      </p>
                    </div>
                    <span className="text-xs text-ink-subtle">
                      {new Date(item.created_at).toLocaleString(
                        locale === "ar" ? "ar-DZ" : locale === "fr" ? "fr-DZ" : "en-US",
                        { dateStyle: "short", timeStyle: "short" }
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
