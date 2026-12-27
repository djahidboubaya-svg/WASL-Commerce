"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";

export default function TermsPage() {
  const { locale, dir, dict } = useI18n();
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;

  const content = {
    ar: {
      title: "شروط الاستعمال",
      updated: "آخر تحديث: ديسمبر 2026",
      back: "العودة للرئيسية",
      sections: [
        {
          heading: "1. نطاق الخدمة",
          body: "توفر منصة WASL Commerce للتجار في الجزائر بنية تحتية تقنية لإنشاء متاجر إلكترونية وإدارة المنتجات والمخزون والطلبات (الدفع عند الاستلام COD). المنصة مزوّد تقني ولا تتدخل كطرف في البيع بين التاجر والزبون النهائي.",
        },
        {
          heading: "2. التزامات التاجر",
          body: "يتحمل التاجر المسؤولية الكاملة عن صحة بيانات المنتجات، الأسعار بالدينار الجزائري، توفر المخزون، جودة السلع، والامتثال للقوانين التجارية المعمول بها في الجزائر. يُمنع عرض أو بيع أي سلع محظورة قانونياً.",
        },
        {
          heading: "3. الاشتراكات والدفع",
          body: "تخضع الباقات المدفوعة للحدود المعلنة في صفحة الأسعار (عدد المتاجر، المنتجات، الطلبات الشهرية). يتم تفعيل الاشتراكات حالياً عبر BaridiMob أو CCP دون أي عمولة إضافية على مبيعات التاجر.",
        },
        {
          heading: "4. تعليق الحساب أو إنهاؤه",
          body: "تحتفظ إدارة المنصة بحق تعليق أي حساب يثبت استخدامه في أنشطة احتيالية أو مخالفة لهذه الشروط، مع إشعار صاحب الحساب عبر البريد الإلكتروني المسجل.",
        },
      ],
    },
    fr: {
      title: "Conditions d'utilisation",
      updated: "Dernière mise à jour : Décembre 2026",
      back: "Retour à l'accueil",
      sections: [
        {
          heading: "1. Objet du service",
          body: "WASL Commerce fournit aux commerçants en Algérie une infrastructure technique pour créer des boutiques en ligne et gérer produits, stocks et commandes (paiement à la livraison COD). La plateforme agit comme prestataire technique et n'est pas partie aux transactions entre marchand et client.",
        },
        {
          heading: "2. Obligations du marchand",
          body: "Le marchand est seul responsable de l'exactitude des fiches produits, des prix en DZD, de la disponibilité des stocks et du respect de la réglementation commerciale algérienne. Toute vente d'articles illicites est strictement interdite.",
        },
        {
          heading: "3. Abonnements et facturation",
          body: "Les offres payantes incluent les limites affichées sur la page Tarifs (boutiques, produits, commandes mensuelles). L'activation s'effectue via BaridiMob ou CCP avec 0% de commission sur vos ventes.",
        },
        {
          heading: "4. Suspension de compte",
          body: "WASL Commerce se réserve le droit de suspendre tout compte impliqué dans des pratiques frauduleuses ou contraires aux présentes conditions, avec notification par e-mail.",
        },
      ],
    },
    en: {
      title: "Terms of Service",
      updated: "Last updated: December 2026",
      back: "Back to Home",
      sections: [
        {
          heading: "1. Scope of Service",
          body: "WASL Commerce provides Algerian merchants with software tools to launch storefronts and manage products, inventory, and Cash on Delivery (COD) orders. The platform is a technical provider and is not a party to transactions between merchants and buyers.",
        },
        {
          heading: "2. Merchant Responsibilities",
          body: "Merchants are solely responsible for product accuracy, DZD pricing, stock fulfillment, product quality, and compliance with Algerian commercial regulations. Prohibited or illegal goods are strictly forbidden.",
        },
        {
          heading: "3. Subscriptions & Billing",
          body: "Paid plans include the limits listed on the Pricing page (stores, products, monthly orders). Subscriptions are currently activated via BaridiMob or CCP with 0% commission on sales.",
        },
        {
          heading: "4. Account Suspension",
          body: "WASL Commerce reserves the right to suspend accounts engaged in fraudulent activity or violations of these terms, with notice sent to the registered email address.",
        },
      ],
    },
  }[locale];

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/">
            <WaslLogo size="sm" />
          </Link>
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/">
              <Button variant="ghost" size="sm">
                <BackIcon className="h-4 w-4" />
                {content.back}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">{content.title}</h1>
        <p className="mt-1 text-xs text-ink-muted">{content.updated}</p>

        <Card className="mt-6">
          <CardContent className="flex flex-col gap-6 p-6">
            {content.sections.map((s) => (
              <section key={s.heading}>
                <h2 className="text-base font-bold text-ink">{s.heading}</h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {s.body}
                </p>
              </section>
            ))}
          </CardContent>
        </Card>
      </main>

      <footer className="border-t border-border bg-surface py-6 text-center text-xs text-ink-muted">
        © {new Date().getFullYear()} WASL Commerce — {dict.brand.badge}
      </footer>
    </div>
  );
}
