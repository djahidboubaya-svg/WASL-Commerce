"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  DEFAULT_LOCALE,
  getDictionary,
  getDirection,
  isSupportedLocale,
  type Dictionary,
  type Locale,
} from "./index";

interface I18nContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  dict: Dictionary;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue>({
  locale: DEFAULT_LOCALE,
  dir: "rtl",
  dict: getDictionary(DEFAULT_LOCALE),
  setLocale: () => {},
});

const STORAGE_KEY = "wasl_commerce_locale";

export function I18nProvider({
  children,
  initialLocale = DEFAULT_LOCALE,
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isSupportedLocale(saved) && saved !== initialLocale) {
      setLocaleState(saved);
    }
    // Sync persisted client preference once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const dir = getDirection(locale);
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
    if (!window.location.pathname.startsWith("/s/")) {
      const currentDict = getDictionary(locale);
      document.title = `${currentDict.brand.name} — ${currentDict.brand.tagline}`;
    }
  }, [locale]);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
    document.cookie = `wasl_locale=${next}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <I18nContext.Provider
      value={{
        locale,
        dir: getDirection(locale),
        dict: getDictionary(locale),
        setLocale,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
