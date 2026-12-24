import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format Algerian Dinar (DZD) amounts cleanly without rounding distortions.
 */
export function formatDZD(
  amount: number,
  locale: "ar" | "fr" | "en" = "ar"
): string {
  const formatted = new Intl.NumberFormat(
    locale === "ar" ? "ar-DZ" : locale === "fr" ? "fr-DZ" : "en-DZ",
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }
  ).format(amount);

  return locale === "ar" ? `${formatted} د.ج` : `${formatted} DZD`;
}
