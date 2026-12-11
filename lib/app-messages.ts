"use client";

import { useMessages } from "@/lib/i18n";
import { DICTIONARIES } from "@/lib/locales";

/** The canonical English `app` strings — per-instance defaults for
 * `useMessages("app", …)`, overridden app-wide by the LocaleProvider. */
export const appMessages = DICTIONARIES.en.app;

/** `const t = useT()` — translate any app key in the active language. */
export function useT() {
  return useMessages("app", appMessages);
}
