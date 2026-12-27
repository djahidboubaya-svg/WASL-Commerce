"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";

export default function PrivacyPage() {
  const { locale, dir, dict } = useI18n();
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;

  const content = {
    ar: {
      title: "سياسة الخصوصية وحماية البيانات",
      updated: "آخر تحديث: ديسمبر 2026",
      back: "العودة للرئيسية",
      sections: [
        {
          heading: "1. البيانات التي نجمعها",
          body: "نجمع بيانات حساب التاجر (الاسم، اسم المؤسسة، البريد الإلكتروني، رقم الهاتف) وبيانات الطلبات التي يدخلها الزبائن عند الطلب من المتجر العام (الاسم، الهاتف، الولاية، البلدية، العنوان) وذلك حصرياً لإتمام وتوصيل الطلبات.",
        },
        {
          heading: "2. عزل البيانات وحمايتها",
          body: "تُحفظ بيانات كل تاجر داخل مساحة معزولة تماماً على مستوى قاعدة البيانات (Row-Level Security)، بحيث لا يمكن لأي تاجر الاطلاع على متاجر أو منتجات أو زبائن تاجر آخر.",
        },
        {
          heading: "3. مشاركة البيانات",
          body: "لا نبيع أو نؤجر بيانات التجار أو زبائنهم لأي جهة خارجية. تُستخدم البيانات فقط لتشغيل المنصة وتقديم الدعم الفني بطلب من التاجر.",
        },
        {
          heading: "4. حقوقك والتواصل",
          body: "يمكنك طلب تصحيح أو حذف بيانات حسابك في أي وقت عبر مراسلتنا على contact@waslcommerce.dz.",
        },
      ],
    },
    fr: {
      title: "Politique de confidentialité",
      updated: "Dernière mise à jour : Décembre 2026",
      back: "Retour à l'accueil",
      sections: [
        {
          heading: "1. Données collectées",
          body: "Nous collectons les informations du compte marchand (nom, enseigne, e-mail, téléphone) ainsi que les coordonnées saisies par les clients lors d'une commande COD (nom, téléphone, wilaya, commune, adresse) uniquement pour traiter et livrer les commandes.",
        },
        {
          heading: "2. Isolation et sécurité",
          body: "Chaque marchand bénéficie d'une isolation stricte au niveau de la base de données (Row-Level Security). Aucun marchand ne peut accéder aux boutiques, produits ou clients d'un autre compte.",
        },
        {
          heading: "3. Partage des données",
          body: "Nous ne vendons ni ne louons aucune donnée commerciale ou client à des tiers. Les données servent exclusivement au fonctionnement technique de la plateforme.",
        },
        {
          heading: "4. Vos droits",
          body: "Vous pouvez demander la rectification ou la suppression de votre compte à tout moment via contact@waslcommerce.dz.",
        },
      ],
    },
    en: {
      title: "Privacy Policy",
      updated: "Last updated: December 2026",
      back: "Back to Home",
      sections: [
        {
          heading: "1. Data We Collect",
          body: "We collect merchant account details (name, business name, email, phone) and customer checkout details (name, phone, wilaya, commune, address) strictly to process and fulfill COD orders.",
        },
        {
          heading: "2. Tenant Isolation & Security",
          body: "Every merchant workspace is strictly isolated at the database level using Row-Level Security (RLS) so no merchant can view another merchant's stores, products, or customers.",
        },
        {
          heading: "3. Data Sharing",
          body: "We never sell or rent merchant or customer data to third parties. Data is used solely to operate the service and provide requested technical support.",
        },
        {
          heading: "4. Your Rights",
          body: "You may request correction or deletion of your account data at any time by contacting contact@waslcommerce.dz.",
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
