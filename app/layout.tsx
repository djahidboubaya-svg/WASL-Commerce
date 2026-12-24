import type { Metadata } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n/context";
import { DEFAULT_LOCALE, getDirection, isSupportedLocale } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "WASL Commerce — تجارتك. شبكتك. نموك.",
  description:
    "Original Algerian digital commerce and commercial management ecosystem.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get("wasl_locale")?.value;
  const initialLocale = isSupportedLocale(cookieLocale)
    ? cookieLocale
    : DEFAULT_LOCALE;
  const dir = getDirection(initialLocale);

  return (
    <html lang={initialLocale} dir={dir} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="font-arabic antialiased">
        <I18nProvider initialLocale={initialLocale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
