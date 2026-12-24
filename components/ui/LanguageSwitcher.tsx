"use client";

import React from "react";
import { useI18n } from "@/lib/i18n/context";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const LABELS: Record<Locale, string> = {
  ar: "العربية",
  fr: "FR",
  en: "EN",
};

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale } = useI18n();

  return (
    <div
      role="group"
      aria-label="Language selector"
      className={cn(
        "inline-flex items-center rounded-xl border border-border bg-surface-subtle p-1",
        className
      )}
    >
      {(["ar", "fr", "en"] as Locale[]).map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLocale(code)}
          className={cn(
            "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
            locale === code
              ? "bg-surface text-ink shadow-sm"
              : "text-ink-muted hover:text-ink"
          )}
          aria-pressed={locale === code}
        >
          {LABELS[code]}
        </button>
      ))}
    </div>
  );
}
