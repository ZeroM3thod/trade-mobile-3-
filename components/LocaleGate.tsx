"use client";

import { useEffect, type ReactNode } from "react";
import { LocaleProvider } from "@/lib/i18n";
import { languageMeta, messagesFor } from "@/lib/locales";
import { setActiveCurrency } from "@/lib/currency";
import { useStore } from "@/lib/store";

/**
 * Bridges the store's language/currency settings into the i18n context and
 * the <html> element: locale, direction (Arabic/Urdu are RTL) and font.
 */
export function LocaleGate({ children }: { children: ReactNode }) {
  const { settings } = useStore();
  const language = settings.language;
  const currency = settings.currency;

  useEffect(() => {
    setActiveCurrency(currency);
  }, [currency]);

  useEffect(() => {
    const meta = languageMeta(language);
    document.documentElement.lang = meta.code;
    document.documentElement.dir = meta.dir;
    return () => {
      document.documentElement.lang = "en";
      document.documentElement.dir = "ltr";
    };
  }, [language]);

  return (
    <LocaleProvider locale={language} messages={messagesFor(language)}>
      {children}
    </LocaleProvider>
  );
}
