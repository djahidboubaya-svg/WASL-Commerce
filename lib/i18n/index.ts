import ar from "@/locales/ar.json";
import fr from "@/locales/fr.json";
import en from "@/locales/en.json";

export type Locale = "ar" | "fr" | "en";
export type Dictionary = typeof ar;

export const DEFAULT_LOCALE: Locale = "ar";
export const SUPPORTED_LOCALES: readonly Locale[] = ["ar", "fr", "en"] as const;

const dictionaries: Record<Locale, Dictionary> = {
  ar,
  fr,
  en,
};

export function isSupportedLocale(value: string | undefined | null): value is Locale {
  return value === "ar" || value === "fr" || value === "en";
}

export function getDirection(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale] ?? dictionaries[DEFAULT_LOCALE];
}
