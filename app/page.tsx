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
} from "lucide-react";
import { WaslLogo } from "@/components/brand/WaslLogo";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { useI18n } from "@/lib/i18n/context";

export default function HomePage() {
  const { dict, dir } = useI18n();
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
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-3xl text-center">
            <Badge variant="brand" className="mb-5">
              <ShieldCheck className="h-3.5 w-3.5" />
              {dict.landing.phaseBadge}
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
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 text-xs text-ink-subtle sm:flex-row sm:px-6">
          <span>© {new Date().getFullYear()} WASL Commerce — {dict.brand.badge}</span>
          <span className="font-mono">Standalone Ecosystem • Phase 1</span>
        </div>
      </footer>
    </div>
  );
}
