import React from "react";
import { cn } from "@/lib/utils";

interface WaslLogoProps {
  className?: string;
  showWordmark?: boolean;
  showTagline?: boolean;
  tagline?: string;
  size?: "sm" | "md" | "lg";
}

/**
 * Original WASL Commerce brand mark.
 * Geometry: Three connected commercial nodes forming a stylized 'W' (وصل),
 * representing Merchants, Inventory, and Customers linked in one ecosystem.
 */
export function WaslLogo({
  className,
  showWordmark = true,
  showTagline = false,
  tagline = "تجارتك. شبكتك. نموك.",
  size = "md",
}: WaslLogoProps) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 44 : 36;

  return (
    <div className={cn("inline-flex items-center gap-3 select-none", className)}>
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="40" height="40" rx="10" fill="#0F172A" />
        {/* Connected geometric commercial lattice */}
        <path
          d="M9 13L14.5 27L20 16.5L25.5 27L31 13"
          stroke="#10B981"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="9" cy="13" r="2.4" fill="#FFFFFF" />
        <circle cx="20" cy="16.5" r="2.4" fill="#F59E0B" />
        <circle cx="31" cy="13" r="2.4" fill="#FFFFFF" />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-tight">
          <span
            className={cn(
              "font-bold tracking-tight text-ink",
              size === "sm" && "text-base",
              size === "md" && "text-lg",
              size === "lg" && "text-2xl"
            )}
          >
            WASL{" "}
            <span className="font-semibold text-brand">Commerce</span>
          </span>
          {showTagline && (
            <span className="text-xs text-ink-muted">{tagline}</span>
          )}
        </div>
      )}
    </div>
  );
}
