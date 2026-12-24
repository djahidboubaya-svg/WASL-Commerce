import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./modules/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "var(--wasl-canvas)",
        surface: "var(--wasl-surface)",
        "surface-subtle": "var(--wasl-surface-subtle)",
        ink: {
          DEFAULT: "var(--wasl-ink)",
          muted: "var(--wasl-ink-muted)",
          subtle: "var(--wasl-ink-subtle)",
        },
        brand: {
          DEFAULT: "var(--wasl-brand)",
          hover: "var(--wasl-brand-hover)",
          soft: "var(--wasl-brand-soft)",
          foreground: "var(--wasl-brand-fg)",
        },
        atlas: {
          900: "#0F172A",
          800: "#1E293B",
          700: "#334155",
          100: "#F1F5F9",
        },
        accent: {
          amber: "#D97706",
          crimson: "#DC2626",
          sky: "#0284C7",
        },
        border: {
          DEFAULT: "var(--wasl-border)",
          strong: "var(--wasl-border-strong)",
        },
      },
      fontFamily: {
        arabic: ["var(--font-ibm-arabic)", "system-ui", "sans-serif"],
        sans: ["var(--font-jakarta)", "var(--font-ibm-arabic)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
      },
      boxShadow: {
        card: "0 1px 2px 0 rgba(15, 23, 42, 0.05), 0 1px 3px 0 rgba(15, 23, 42, 0.04)",
        elevated: "0 10px 25px -5px rgba(15, 23, 42, 0.08), 0 4px 10px -4px rgba(15, 23, 42, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
