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
  ShoppingBag,
  Package,
  HelpCircle,
  Mail,
  Phone,
  CheckCircle2,
} from "lucide-react";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";
import { formatDzd } from "@/lib/commercial/helpers";

export interface PublicSubscriptionPlan {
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
  max_employees?: number;
  max_warehouses?: number;
}

export function LandingPageView({
  plans,
}: {
  plans: PublicSubscriptionPlan[];
}) {
  const { dict, dir, locale } = useI18n();
  const ArrowIcon = dir === "rtl" ? ArrowLeft : ArrowRight;
  const numLocale =
    locale === "ar" ? "ar-DZ" : locale === "fr" ? "fr-DZ" : "en-US";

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
      nav: {
        features: "المزايا",
        how: "كيف يعمل",
        pricing: "الأسعار",
        faq: "الأسئلة الشائعة",
        contact: "اتصل بنا",
      },
      badge: "منصة التجارة الإلكترونية الجزائرية — 58 ولاية • الدفع عند الاستلام",
      stats: [
        { value: "58", label: "ولاية جزائرية مدعومة" },
        { value: "0%", label: "عمولة على المبيعات" },
        { value: "2 د", label: "لإطلاق متجرك الأول" },
        { value: "COD", label: "دفع عند الاستلام + واتساب" },
      ],
      previewTitle: "نظرة من داخل المنصة",
      previewSubtitle:
        "لوحة تحكم واضحة للتاجر + صفحة متجر سريعة مهيأة للهاتف والطلب المباشر بدون تسجيل حساب للزبون.",
      previewCard1Title: "لوحة تحكم التاجر",
      previewCard1Items: [
        "متابعة الطلبات الواردة وتغيير حالتها (جديد ← مؤكّد ← مشحون ← مسلّم)",
        "تعديل أسعار التوصيل للمنزل والمكتب (Stop Desk) للـ 58 ولاية بضغطة زر",
        "تنبيهات تلقائية عند انخفاض المخزون مع دعم عدة مستودعات",
      ],
      previewCard2Title: "واجهة المتجر العامة للزبون",
      previewCard2Items: [
        "نموذج طلب COD مباشر في نفس الصفحة (الاسم، الهاتف، الولاية، البلدية)",
        "حساب تلقائي لسعر التوصيل والتوصيل المجاني حسب الولاية",
        "زر طلب وتواصل سريع عبر واتساب + صور مضغوطة لسرعة التحميل على 4G",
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
      pricingTitle: "باقات واضحة تناسب حجم تجارتك",
      pricingSubtitle:
        "تجربة مجانية لبدء متجرك بدون بطاقة بنكية. تفعيل الاشتراكات متاح عبر BaridiMob أو CCP.",
      popular: "الأكثر طلباً",
      perMonth: "/ شهرياً",
      annualNote: "أو سنوياً",
      storesLabel: "متجر",
      productsLabel: "منتج",
      ordersLabel: "طلب / شهر",
      codIncluded: "الدفع عند الاستلام (COD) + 58 ولاية",
      zeroCommission: "0% عمولة على المبيعات",
      choosePlan: "ابدأ بهذه الباقة",
      transparencyTitle: "شفافية تامة حول الدفع والتوصيل",
      transparencyDesc:
        "تدعم المنصة حالياً الدفع عند الاستلام (COD) وإدارة أسعار التوصيل يدوياً أو جماعياً للـ 58 ولاية. التكامل المباشر مع شركات التوصيل والدفع الإلكتروني (CIB / الذهبية) قيد التطوير وسيتم تفعيلهما فور جاهزيتهما.",
      faqTitle: "الأسئلة الشائعة",
      faqs: [
        {
          q: "هل تأخذون عمولة على مبيعاتي؟",
          a: "لا، عمولة المنصة 0% على جميع المبيعات. تدفع فقط قيمة الاشتراك الشهري أو السنوي للباقة التي تناسبك.",
        },
        {
          q: "ما هي طرق الدفع المتاحة للزبائن حالياً؟",
          a: "الدفع عند الاستلام (COD) هو الطريقة المفعّلة حالياً، وهو الأنسب للسوق الجزائري. أما اشتراكك في المنصة فيُفعّل عبر BaridiMob أو CCP.",
        },
        {
          q: "هل أحتاج إلى خبرة تقنية لإنشاء متجري؟",
          a: "إطلاقاً. بعد التسجيل يتبع معك مساعد الإعداد خطوة بخطوة: إنشاء متجر ← إضافة فئة ← إضافة منتج ← ضبط أسعار الـ 58 ولاية ← مشاركة الرابط.",
        },
        {
          q: "هل المتجر يعمل بسلاسة على الهاتف؟",
          a: "نعم، الواجهة مصممة أولاً للهواتف الذكية مع ضغط تلقائي للصور لضمان فتح سريع من إعلانات فيسبوك وتيك توك.",
        },
      ],
      footerLegal: {
        terms: "شروط الاستعمال",
        privacy: "سياسة الخصوصية",
        contact: "اتصل بنا",
      },
      footerRight: "الدفع عند الاستلام • 58 ولاية • الجزائر",
    },
    fr: {
      nav: {
        features: "Avantages",
        how: "Fonctionnement",
        pricing: "Tarifs",
        faq: "FAQ",
        contact: "Contact",
      },
      badge: "Plateforme E-Commerce Algérie — 58 Wilayas • Paiement à la livraison",
      stats: [
        { value: "58", label: "Wilayas configurables" },
        { value: "0%", label: "Commission sur vos ventes" },
        { value: "2 min", label: "Pour lancer votre boutique" },
        { value: "COD", label: "Paiement à la livraison + WhatsApp" },
      ],
      previewTitle: "Aperçu de la plateforme",
      previewSubtitle:
        "Un tableau de bord marchand complet et une boutique publique ultra-rapide pensée pour le mobile.",
      previewCard1Title: "Tableau de bord marchand",
      previewCard1Items: [
        "Suivi des commandes COD étape par étape (Nouvelle → Confirmée → Expédiée → Livrée)",
        "Tarification Domicile & Stop Desk des 58 wilayas en un clic",
        "Alertes automatiques de stock bas et gestion multi-entrepôts",
      ],
      previewCard2Title: "Boutique publique client",
      previewCard2Items: [
        "Formulaire de commande COD direct sans création de compte client",
        "Calcul automatique des frais de livraison et seuils de gratuité par wilaya",
        "Bouton WhatsApp intégré + compression WebP automatique pour mobile 4G",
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
      pricingTitle: "Des tarifs transparents adaptés à votre activité",
      pricingSubtitle:
        "Démarrez sans carte bancaire. Activation des abonnements via BaridiMob ou CCP.",
      popular: "Populaire",
      perMonth: "/ mois",
      annualNote: "ou annuel",
      storesLabel: "boutique(s)",
      productsLabel: "produits",
      ordersLabel: "commandes / mois",
      codIncluded: "Paiement à la livraison (COD) • 58 wilayas",
      zeroCommission: "0% de commission sur vos ventes",
      choosePlan: "Choisir cette offre",
      transparencyTitle: "Transparence paiement & livraison",
      transparencyDesc:
        "La plateforme prend actuellement en charge le paiement à la livraison (COD) et la gestion des tarifs sur les 58 wilayas. Les connecteurs transporteurs API et le paiement en ligne (CIB / Edahabia) arriveront dans une prochaine étape.",
      faqTitle: "Questions fréquentes",
      faqs: [
        {
          q: "Prenez-vous une commission sur mes ventes ?",
          a: "Non, 0% de commission. Vous réglez uniquement votre abonnement mensuel ou annuel.",
        },
        {
          q: "Quels modes de paiement sont disponibles pour mes clients ?",
          a: "Le paiement à la livraison (COD) est actif dès maintenant. Votre abonnement plateforme se règle par BaridiMob ou CCP.",
        },
        {
          q: "Faut-il des compétences techniques pour démarrer ?",
          a: "Aucune. Un guide de démarrage intégré vous accompagne étape par étape jusqu'à la mise en ligne.",
        },
        {
          q: "La boutique est-elle optimisée pour mobile ?",
          a: "Oui, conçue mobile-first avec compression d'images automatique pour convertir le trafic Facebook & TikTok.",
        },
      ],
      footerLegal: {
        terms: "Conditions d'utilisation",
        privacy: "Confidentialité",
        contact: "Contact",
      },
      footerRight: "Paiement à la livraison • 58 Wilayas • Algérie",
    },
    en: {
      nav: {
        features: "Features",
        how: "How it works",
        pricing: "Pricing",
        faq: "FAQ",
        contact: "Contact",
      },
      badge: "Algerian COD E-Commerce Platform — 58 Wilayas",
      stats: [
        { value: "58", label: "Algerian Wilayas Supported" },
        { value: "0%", label: "Sales Commission" },
        { value: "2 min", label: "To Launch Your Store" },
        { value: "COD", label: "Cash on Delivery + WhatsApp" },
      ],
      previewTitle: "Inside WASL Commerce",
      previewSubtitle:
        "A clear merchant workspace paired with a fast mobile-first COD storefront.",
      previewCard1Title: "Merchant Control Panel",
      previewCard1Items: [
        "Structured COD order lifecycle (New → Confirmed → Shipped → Delivered)",
        "One-click 58-wilaya Home & Stop-Desk delivery pricing",
        "Configurable low-stock alerts with multi-warehouse tracking",
      ],
      previewCard2Title: "Public Customer Storefront",
      previewCard2Items: [
        "Direct single-page COD checkout with no customer account required",
        "Automatic wilaya delivery fee & free-shipping calculation",
        "Instant WhatsApp button + automatic WebP image compression for 4G",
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
      pricingTitle: "Transparent plans built for Algerian merchants",
      pricingSubtitle:
        "Start without a credit card. Activate plans anytime via BaridiMob or CCP.",
      popular: "Most Popular",
      perMonth: "/ month",
      annualNote: "or annual",
      storesLabel: "store(s)",
      productsLabel: "products",
      ordersLabel: "orders / mo",
      codIncluded: "Cash on Delivery (COD) • 58 Wilayas",
      zeroCommission: "0% sales commission",
      choosePlan: "Get Started",
      transparencyTitle: "Payment & Delivery Transparency",
      transparencyDesc:
        "WASL Commerce currently supports Cash on Delivery (COD) and full 58-wilaya rate management. Live carrier API integrations and online payment (CIB / Edahabia) are planned for upcoming releases.",
      faqTitle: "Frequently Asked Questions",
      faqs: [
        {
          q: "Do you charge any commission on my sales?",
          a: "No, 0% commission on sales. You only pay the fixed plan subscription.",
        },
        {
          q: "Which payment methods are currently supported?",
          a: "Cash on Delivery (COD) is live for shoppers. Platform subscriptions are activated via BaridiMob or CCP.",
        },
        {
          q: "Do I need technical skills to launch?",
          a: "Not at all. An in-dashboard onboarding checklist guides you from store creation to your first order.",
        },
        {
          q: "Is the storefront optimized for mobile shoppers?",
          a: "Yes — designed mobile-first with WebP compression for fast loading from Facebook & TikTok ads.",
        },
      ],
      footerLegal: {
        terms: "Terms of Service",
        privacy: "Privacy Policy",
        contact: "Contact Us",
      },
      footerRight: "Cash on Delivery • 58 Wilayas • Algeria",
    },
  }[locale];

  function getPlanDisplayName(plan: PublicSubscriptionPlan) {
    if (locale === "ar") return plan.name_ar;
    if (locale === "fr") return plan.name_fr;
    return plan.name_en;
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <Link href="/" aria-label="WASL Commerce Home" className="shrink-0">
            <WaslLogo showTagline tagline={dict.brand.tagline} />
          </Link>

          <nav
            aria-label="Primary"
            className="hidden items-center gap-6 text-sm font-medium text-ink-muted md:flex"
          >
            <a href="#features" className="transition-colors hover:text-brand">
              {copy.nav.features}
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-brand">
              {copy.nav.how}
            </a>
            <a href="#pricing" className="transition-colors hover:text-brand">
              {copy.nav.pricing}
            </a>
            <a href="#faq" className="transition-colors hover:text-brand">
              {copy.nav.faq}
            </a>
            <Link href="/contact" className="transition-colors hover:text-brand">
              {copy.nav.contact}
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <LanguageSwitcher />
            <Link href="/login" className="hidden sm:inline-flex">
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
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="brand" className="mb-5">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>{copy.badge}</span>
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
          <div className="mt-14 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-4 sm:p-6">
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

          {/* Platform Preview Showcase */}
          <div className="mt-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-xl font-bold text-ink sm:text-2xl">
                {copy.previewTitle}
              </h2>
              <p className="mt-2 text-sm text-ink-muted sm:text-base">
                {copy.previewSubtitle}
              </p>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <Card className="overflow-hidden border-brand/20">
                <div className="flex items-center justify-between border-b border-border bg-surface-subtle/70 px-5 py-3">
                  <span className="flex items-center gap-2 text-sm font-bold text-ink">
                    <Package className="h-4 w-4 text-brand" />
                    {copy.previewCard1Title}
                  </span>
                  <Badge variant="brand">Dashboard</Badge>
                </div>
                <CardContent className="flex flex-col gap-3 p-5">
                  {copy.previewCard1Items.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-ink-muted"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              <Card className="overflow-hidden border-brand/20">
                <div className="flex items-center justify-between border-b border-border bg-surface-subtle/70 px-5 py-3">
                  <span className="flex items-center gap-2 text-sm font-bold text-ink">
                    <ShoppingBag className="h-4 w-4 text-brand" />
                    {copy.previewCard2Title}
                  </span>
                  <Badge variant="sky">/s/your-store</Badge>
                </div>
                <CardContent className="flex flex-col gap-3 p-5">
                  {copy.previewCard2Items.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-ink-muted"
                    >
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{item}</span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>
          </div>

          {/* How It Works (3 Steps) */}
          <div id="how-it-works" className="mt-20 scroll-mt-20">
            <h2 className="text-center text-xl font-bold text-ink sm:text-2xl">
              {copy.howTitle}
            </h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {copy.steps.map((step) => {
                const Icon = step.icon;
                return (
                  <Card key={step.title} className="h-full">
                    <CardContent className="flex flex-col gap-3 p-5">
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
          <div id="features" className="mt-20 scroll-mt-20">
            <h2 className="text-center text-xl font-bold text-ink sm:text-2xl">
              {dict.landing.pillarsTitle}
            </h2>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {pillars.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <Card key={pillar.title} className="h-full">
                    <CardContent className="flex flex-col gap-3 p-5">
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

          {/* Pricing Plans (Synced with DB & Admin) */}
          <div id="pricing" className="mt-24 scroll-mt-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-ink sm:text-3xl">
                {copy.pricingTitle}
              </h2>
              <p className="mt-3 text-sm text-ink-muted sm:text-base">
                {copy.pricingSubtitle}
              </p>
            </div>

            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {plans.map((plan, idx) => {
                const featured = plan.code === "business" || idx === 1;
                return (
                  <Card
                    key={plan.id}
                    className={`flex h-full flex-col justify-between ${
                      featured ? "border-2 border-brand shadow-md" : ""
                    }`}
                  >
                    <CardContent className="flex flex-1 flex-col justify-between gap-6 p-6">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-base font-bold text-ink">
                            {getPlanDisplayName(plan)}
                          </h3>
                          {featured && (
                            <Badge variant="brand">{copy.popular}</Badge>
                          )}
                        </div>
                        <div className="mt-4 flex items-baseline gap-1.5">
                          <span className="text-3xl font-extrabold text-ink">
                            {formatDzd(plan.monthly_price_dzd)}
                          </span>
                          <span className="text-xs text-ink-muted">
                            {copy.perMonth}
                          </span>
                        </div>
                        {plan.annual_price_dzd > 0 && (
                          <p className="mt-1 text-xs text-ink-subtle">
                            {copy.annualNote}: {formatDzd(plan.annual_price_dzd)}
                          </p>
                        )}
                        <ul className="mt-6 flex flex-col gap-2.5 text-sm text-ink-muted">
                          <li className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>
                              {plan.max_stores.toLocaleString(numLocale)}{" "}
                              {copy.storesLabel}
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>
                              {plan.max_products.toLocaleString(numLocale)}{" "}
                              {copy.productsLabel}
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>
                              {plan.max_monthly_orders.toLocaleString(numLocale)}{" "}
                              {copy.ordersLabel}
                            </span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{copy.codIncluded}</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                            <span>{copy.zeroCommission}</span>
                          </li>
                        </ul>
                      </div>

                      <Link href="/register" className="w-full">
                        <Button
                          variant={featured ? "primary" : "outline"}
                          className="w-full"
                        >
                          {copy.choosePlan}
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Payment & Delivery Transparency Banner */}
            <div className="mt-8 rounded-2xl border border-border bg-surface-subtle/60 p-5 text-center">
              <p className="text-sm font-semibold text-ink">
                {copy.transparencyTitle}
              </p>
              <p className="mx-auto mt-1.5 max-w-3xl text-xs leading-relaxed text-ink-muted sm:text-sm">
                {copy.transparencyDesc}
              </p>
            </div>
          </div>

          {/* FAQ Section */}
          <div id="faq" className="mt-24 scroll-mt-20">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="flex items-center justify-center gap-2 text-2xl font-bold text-ink sm:text-3xl">
                <HelpCircle className="h-6 w-6 text-brand" />
                {copy.faqTitle}
              </h2>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {copy.faqs.map((faq) => (
                <Card key={faq.q}>
                  <CardContent className="p-5">
                    <h3 className="text-sm font-bold text-ink sm:text-base">
                      {faq.q}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                      {faq.a}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-10">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 sm:px-6">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
            <div>
              <WaslLogo size="sm" showTagline tagline={dict.brand.tagline} />
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-ink-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-brand" />
                  contact@waslcommerce.dz
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-brand" />
                  +213 550 00 00 00
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-ink-muted">
              <Link href="/terms" className="transition-colors hover:text-brand">
                {copy.footerLegal.terms}
              </Link>
              <Link href="/privacy" className="transition-colors hover:text-brand">
                {copy.footerLegal.privacy}
              </Link>
              <Link href="/contact" className="transition-colors hover:text-brand">
                {copy.footerLegal.contact}
              </Link>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-2 border-t border-border pt-6 text-xs text-ink-muted sm:flex-row">
            <span>
              © {new Date().getFullYear()} WASL Commerce — {dict.brand.badge}
            </span>
            <span>{copy.footerRight}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
