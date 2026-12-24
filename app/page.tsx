"use client";

import React from "react";
import Link from "next/link";
import {
  BarChart3,
  Building2,
  ShieldCheck,
  Truck,
  ArrowLeft,
  ArrowRight,
  Check,
  Sparkles,
  Share2,
  Store,
} from "lucide-react";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";

export default function HomePage() {
  const { dict, dir, locale } = useI18n();
  const ArrowIcon = dir === "rtl" ? ArrowLeft : ArrowRight;

  const pillars = [
    {
      icon: Building2,
      title: dict.landing.pillar1Title,
      description: dict.landing.pillar1Desc,
    },
    {
      icon: BarChart3,
      title: dict.landing.pillar2Title,
      description: dict.landing.pillar2Desc,
    },
    {
      icon: Truck,
      title: dict.landing.pillar3Title,
      description: dict.landing.pillar3Desc,
    },
  ];

  const copy = {
    ar: {
      badge: "منصة التجارة الإلكترونية الجزائرية — 58 ولاية • COD",
      stats: [
        { value: "58", label: "ولاية جزائرية مدعومة" },
        { value: "0%", label: "عمولة على المبيعات" },
        { value: "2 د", label: "لإطلاق متجرك الأول" },
        { value: "COD", label: "دفع عند الاستلام + واتساب" },
      ],
      howTitle: "أطلق متجرك وابدأ البيع في 3 خطوات",
      steps: [
        {
          icon: Store,
          title: "1. أنشئ متجرك مجاناً",
          desc: "سجّل في دقيقة واحصل على رابط متجرك المباشر بلوحة تحكم كاملة ومعزولة.",
        },
        {
          icon: Sparkles,
          title: "2. أضف منتجاتك وأسعار التوصيل",
          desc: "ارفع صور منتجاتك (تُضغط تلقائياً لسرعة التصفح) واضبط أسعار التوصيل للـ 58 ولاية بضغطة زر.",
        },
        {
          icon: Share2,
          title: "3. شارك على فيسبوك وتيك توك",
          desc: "وجّه إعلاناتك مباشرة لرابط متجرك واستقبل طلبات الدفع عند الاستلام منظمة بدون فوضى الرسائل.",
        },
      ],
      pricingTitle: "باقات شفافة تناسب التاجر الجزائري",
      pricingSubtitle:
        "ابدأ مجاناً لمدة 30 يوماً بدون بطاقة بنكية. الدفع لاحقاً عبر BaridiMob أو CCP.",
      popular: "الأكثر طلباً",
      plans: [
        {
          name: "Starter (تجربة مجانية)",
          price: "0 دج",
          period: "/ 30 يوم",
          featured: false,
          features: [
            "متجر إلكتروني جاهز بـ 58 ولاية",
            "نموذج طلب COD سريع + زر واتساب",
            "إدارة المنتجات والمخزون والطلبات",
            "0% عمولة على مبيعاتك",
          ],
          cta: "ابدأ مجاناً الآن",
        },
        {
          name: "Growth (التاجر النشط)",
          price: "1,900 دج",
          period: "/ شهر",
          featured: true,
          features: [
            "متاجر ومنتجات غير محدودة",
            "ضغط تلقائي للصور + سرعة فائقة",
            "إحصائيات أرباح وتنبيهات المخزون",
            "دعم فني مباشر عبر واتساب",
          ],
          cta: "جرّب 30 يوم مجاناً",
        },
        {
          name: "Pro (الفرق والعلامات)",
          price: "4,500 دج",
          period: "/ شهر",
          featured: false,
          features: [
            "كل مميزات Growth + صلاحيات الفريق",
            "عدة مخازن ومتابعة حركة المخزون",
            "دومين خاص (yourdomain.dz / .com)",
            "أولوية في الدعم والتكاملات القادمة",
          ],
          cta: "ابدأ بباقة Pro",
        },
      ],
      footerRight: "الدفع عند الاستلام • 58 ولاية • الجزائر",
    },
    fr: {
      badge: "Plateforme E-Commerce Algérie — 58 Wilayas • COD",
      stats: [
        { value: "58", label: "Wilayas configurables" },
        { value: "0%", label: "Commission sur vos ventes" },
        { value: "2 min", label: "Pour lancer votre boutique" },
        { value: "COD", label: "Paiement à la livraison + WhatsApp" },
      ],
      howTitle: "Lancez votre boutique en 3 étapes simples",
      steps: [
        {
          icon: Store,
          title: "1. Créez votre espace gratuit",
          desc: "Inscrivez-vous en 1 minute et obtenez votre lien boutique dédié avec tableau de bord complet.",
        },
        {
          icon: Sparkles,
          title: "2. Ajoutez produits & tarifs 58 wilayas",
          desc: "Images compressées automatiquement en WebP pour un chargement ultra-rapide sur mobile.",
        },
        {
          icon: Share2,
          title: "3. Partagez sur Facebook & TikTok",
          desc: "Dirigez vos publicités vers votre boutique et recevez des commandes COD structurées.",
        },
      ],
      pricingTitle: "Des tarifs pensés pour les commerçants algériens",
      pricingSubtitle:
        "Démarrez gratuitement pendant 30 jours sans carte bancaire. Paiement via BaridiMob ou CCP.",
      popular: "Populaire",
      plans: [
        {
          name: "Starter (Essai gratuit)",
          price: "0 DZD",
          period: "/ 30 jours",
          featured: false,
          features: [
            "Boutique COD prête sur 58 wilayas",
            "Commande directe + bouton WhatsApp",
            "Gestion catalogue, stock & commandes",
            "0% de commission sur vos ventes",
          ],
          cta: "Commencer gratuitement",
        },
        {
          name: "Growth (Commerçant actif)",
          price: "1 900 DZD",
          period: "/ mois",
          featured: true,
          features: [
            "Boutiques & produits illimités",
            "Compression WebP auto & cache rapide",
            "KPIs revenus COD & alertes stock bas",
            "Support direct sur WhatsApp",
          ],
          cta: "Essayer 30 jours gratuits",
        },
        {
          name: "Pro (Équipes & Marques)",
          price: "4 500 DZD",
          period: "/ mois",
          featured: false,
          features: [
            "Tout Growth + rôles d'équipe (RBAC)",
            "Multi-entrepôts & traçabilité stock",
            "Domaine personnalisé (.dz / .com)",
            "Support prioritaire & intégrations",
          ],
          cta: "Choisir Pro",
        },
      ],
      footerRight: "Paiement à la livraison • 58 Wilayas • Algérie",
    },
    en: {
      badge: "Algerian COD E-Commerce Platform — 58 Wilayas",
      stats: [
        { value: "58", label: "Algerian Wilayas Supported" },
        { value: "0%", label: "Sales Commission" },
        { value: "2 min", label: "To Launch Your Store" },
        { value: "COD", label: "Cash on Delivery + WhatsApp" },
      ],
      howTitle: "Launch your store and sell in 3 steps",
      steps: [
        {
          icon: Store,
          title: "1. Create your free store",
          desc: "Sign up in 1 minute and get your dedicated storefront URL and isolated dashboard.",
        },
        {
          icon: Sparkles,
          title: "2. Add products & 58-wilaya rates",
          desc: "Auto-compressed WebP product images and one-click 58-wilaya Home/Stop-Desk delivery pricing.",
        },
        {
          icon: Share2,
          title: "3. Share on Facebook & TikTok",
          desc: "Send ad traffic directly to your store and receive structured COD orders without DM chaos.",
        },
      ],
      pricingTitle: "Transparent pricing built for Algerian merchants",
      pricingSubtitle:
        "Start free for 30 days with no credit card. Upgrade anytime via BaridiMob or CCP.",
      popular: "Most Popular",
      plans: [
        {
          name: "Starter (Free Trial)",
          price: "0 DZD",
          period: "/ 30 days",
          featured: false,
          features: [
            "COD storefront across 58 wilayas",
            "Instant checkout + WhatsApp button",
            "Catalog, inventory & order management",
            "0% commission on sales",
          ],
          cta: "Start Free Now",
        },
        {
          name: "Growth (Active Merchant)",
          price: "1,900 DZD",
          period: "/ month",
          featured: true,
          features: [
            "Unlimited stores & products",
            "Auto WebP compression & fast caching",
            "Live COD revenue KPIs & stock alerts",
            "Direct WhatsApp support",
          ],
          cta: "Try 30 Days Free",
        },
        {
          name: "Pro (Teams & Brands)",
          price: "4,500 DZD",
          period: "/ month",
          featured: false,
          features: [
            "Everything in Growth + Team RBAC",
            "Multi-warehouse inventory tracking",
            "Custom domain (.dz / .com)",
            "Priority support & upcoming integrations",
          ],
          cta: "Start with Pro",
        },
      ],
      footerRight: "Cash on Delivery • 58 Wilayas • Algeria",
    },
  }[locale];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" aria-label="WASL Commerce Home">
            <WaslLogo showTagline tagline={dict.brand.tagline} />
          </Link>

          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/login">
              <Button variant="ghost" size="sm">
                {dict.nav.login}
              </Button>
            </Link>
            <Link href="/register">
              <Button variant="primary" size="sm">
                {dict.nav.register}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="brand" className="mb-5">
              <ShieldCheck className="h-3.5 w-3.5" />
              {copy.badge}
            </Badge>

            <h1 className="text-3xl font-bold tracking-tight text-ink sm:text-5xl leading-tight">
              {dict.landing.heroTitle}
            </h1>

            <p className="mt-5 text-base leading-relaxed text-ink-muted sm:text-lg">
              {dict.landing.heroSubtitle}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/register">
                <Button size="lg" variant="primary">
                  {dict.landing.ctaPrimary}
                  <ArrowIcon className="h-4 w-4" />
                </Button>
              </Link>
              <Link href="/login">
                <Button size="lg" variant="outline">
                  {dict.landing.ctaSecondary}
                </Button>
              </Link>
            </div>
          </div>

          {/* Trust & Key Metrics Strip */}
          <div className="mt-14 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface p-6 sm:grid-cols-4">
            {copy.stats.map((stat) => (
              <div key={stat.label} className="text-center">
                <p className="text-2xl font-bold text-brand sm:text-3xl">
                  {stat.value}
                </p>
                <p className="mt-1 text-xs text-ink-muted sm:text-sm">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>

          {/* How It Works (3 Steps) */}
          <div className="mt-20">
            <h2 className="text-center text-xl font-semibold text-ink sm:text-2xl">
              {copy.howTitle}
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {copy.steps.map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.title} className="h-full">
                    <CardContent className="flex flex-col gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-semibold text-ink">
                        {step.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-ink-muted">
                        {step.desc}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Three Strategic Pillars */}
          <div className="mt-20">
            <h2 className="text-center text-xl font-semibold text-ink sm:text-2xl">
              {dict.landing.pillarsTitle}
            </h2>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {pillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <Card key={pillar.title} className="h-full">
                    <CardContent className="flex flex-col gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-semibold text-ink">
                        {pillar.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-ink-muted">
                        {pillar.description}
                      </p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Pricing Plans (DZD) */}
          <div id="pricing" className="mt-24">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-ink sm:text-3xl">
                {copy.pricingTitle}
              </h2>
              <p className="mt-3 text-sm text-ink-muted sm:text-base">
                {copy.pricingSubtitle}
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {copy.plans.map((plan) => (
                <Card
                  key={plan.name}
                  className={`flex h-full flex-col justify-between ${
                    plan.featured ? "border-2 border-brand shadow-md" : ""
                  }`}
                >
                  <CardContent className="flex flex-1 flex-col justify-between gap-6">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-ink">
                          {plan.name}
                        </h3>
                        {plan.featured && (
                          <Badge variant="brand">{copy.popular}</Badge>
                        )}
                      </div>
                      <div className="mt-4 flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold text-ink">
                          {plan.price}
                        </span>
                        <span className="text-xs text-ink-muted">
                          {plan.period}
                        </span>
                      </div>
                      <ul className="mt-6 flex flex-col gap-2.5 text-sm text-ink-muted">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <Link href="/register" className="w-full">
                      <Button
                        variant={plan.featured ? "primary" : "outline"}
                        className="w-full"
                      >
                        {plan.cta}
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-ink-subtle sm:flex-row sm:px-6">
          <span>
            © {new Date().getFullYear()} WASL Commerce — {dict.brand.badge}
          </span>
          <span>{copy.footerRight}</span>
        </div>
      </footer>
    </div>
  );
}
