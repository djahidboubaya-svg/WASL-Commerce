"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mail, Phone, MessageCircle, Clock } from "lucide-react";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";

export default function ContactPage() {
  const { locale, dir, dict } = useI18n();
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;

  const t = {
    ar: {
      title: "اتصل بفريق WASL Commerce",
      subtitle:
        "هل لديك استفسار حول الباقات، تفعيل الاشتراك عبر BaridiMob/CCP، أو دعم متجرك؟ نحن هنا لمساعدتك.",
      back: "العودة للرئيسية",
      emailTitle: "البريد الإلكتروني",
      phoneTitle: "الهاتف",
      whatsappTitle: "واتساب الدعم التجاري",
      whatsappCta: "تحدث معنا عبر واتساب",
      hoursTitle: "أوقات العمل",
      hoursDesc: "السبت إلى الخميس — 09:00 إلى 18:00 (توقيت الجزائر)",
      startCta: "أو أنشئ حسابك التجاري الآن",
    },
    fr: {
      title: "Contacter l'équipe WASL Commerce",
      subtitle:
        "Une question sur nos offres, l'activation BaridiMob/CCP ou le lancement de votre boutique ? Écrivez-nous.",
      back: "Retour à l'accueil",
      emailTitle: "E-mail",
      phoneTitle: "Téléphone",
      whatsappTitle: "Support WhatsApp",
      whatsappCta: "Discuter sur WhatsApp",
      hoursTitle: "Horaires",
      hoursDesc: "Samedi au Jeudi — 09h00 à 18h00 (Heure d'Alger)",
      startCta: "Ou créez votre compte marchand maintenant",
    },
    en: {
      title: "Contact WASL Commerce",
      subtitle:
        "Questions about plans, BaridiMob/CCP activation, or setting up your store? Reach out to our team.",
      back: "Back to Home",
      emailTitle: "Email",
      phoneTitle: "Phone",
      whatsappTitle: "WhatsApp Support",
      whatsappCta: "Chat on WhatsApp",
      hoursTitle: "Support Hours",
      hoursDesc: "Saturday to Thursday — 09:00 to 18:00 (Algiers Time)",
      startCta: "Or create your merchant account now",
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
                {t.back}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-10 sm:px-6">
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">{t.title}</h1>
        <p className="mt-2 text-sm text-ink-muted sm:text-base">{t.subtitle}</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <Card>
            <CardContent className="flex items-start gap-3 p-5">
              <div className="rounded-xl bg-brand-soft p-2.5 text-brand">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">{t.emailTitle}</h2>
                <a
                  href="mailto:contact@waslcommerce.dz"
                  className="mt-1 block text-sm text-brand hover:underline"
                >
                  contact@waslcommerce.dz
                </a>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 p-5">
              <div className="rounded-xl bg-brand-soft p-2.5 text-brand">
                <Phone className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">{t.phoneTitle}</h2>
                <p className="mt-1 text-sm text-ink-muted" dir="ltr">
                  +213 550 00 00 00
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 p-5">
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">{t.whatsappTitle}</h2>
                <a
                  href="https://wa.me/213550000000"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-block text-sm font-semibold text-emerald-700 hover:underline"
                >
                  {t.whatsappCta}
                </a>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-start gap-3 p-5">
              <div className="rounded-xl bg-brand-soft p-2.5 text-brand">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-ink">{t.hoursTitle}</h2>
                <p className="mt-1 text-sm text-ink-muted">{t.hoursDesc}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="mt-8 text-center">
          <Link href="/register">
            <Button size="lg">{t.startCta}</Button>
          </Link>
        </div>
      </main>

      <footer className="border-t border-border bg-surface py-6 text-center text-xs text-ink-muted">
        © {new Date().getFullYear()} WASL Commerce — {dict.brand.badge}
      </footer>
    </div>
  );
}
