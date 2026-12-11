"use client";

import { Check } from "lucide-react";
import { motion } from "motion/react";
import { Card, SubPage } from "@/components/SubPage";
import { useT } from "@/lib/app-messages";
import { useStore } from "@/lib/store";
import { CURRENCY_LIST, fmtAmount, getActiveCurrency, type CurrencyCode } from "@/lib/currency";
import { LANGUAGES, type LanguageCode } from "@/lib/locales";

export default function AppSettingsPage() {
  const t = useT();
  const s = useStore();
  const active = s.settings.currency;
  const meta = getActiveCurrency();

  return (
    <SubPage title={t("appsettings.title")} subtitle={t("appsettings.subtitle")}>
      {/* ---- Language ---- */}
      <div className="px-1">
        <p className="text-[13px] font-bold text-text-primary">{t("appsettings.language")}</p>
        <p className="text-[10px] text-text-dim mt-0.5">{t("appsettings.languageHint")}</p>
      </div>
      <Card className="p-2.5 grid grid-cols-2 gap-2.5">
        {LANGUAGES.map((lang) => {
          const isActive = s.settings.language === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => s.updateSettings({ language: lang.code as LanguageCode })}
              className={`relative flex items-center justify-between rounded-xl px-3.5 py-3 border text-start transition-colors ${
                isActive ? "bg-volt/15 border-volt/60" : "bg-olive-bg/70 border-border"
              }`}
            >
              <span>
                <span className={`block text-[13px] font-bold ${isActive ? "text-volt" : "text-text-primary"}`}>
                  {lang.native}
                </span>
                <span className="block text-[9px] text-text-dim mt-0.5">{lang.english}</span>
              </span>
              {isActive && (
                <motion.span layoutId="lang-check" className="w-5 h-5 rounded-full bg-volt flex items-center justify-center shrink-0">
                  <Check size={12} className="text-text-dark" strokeWidth={3} />
                </motion.span>
              )}
            </button>
          );
        })}
      </Card>

      {/* ---- Currency exchange (live conversion) ---- */}
      <div className="px-1 pt-1">
        <p className="text-[13px] font-bold text-text-primary">{t("appsettings.currency")}</p>
        <p className="text-[10px] text-text-dim mt-0.5">{t("appsettings.currencyHint")}</p>
      </div>
      <Card className="p-2.5 space-y-1">
        {CURRENCY_LIST.map((c) => {
          const isActive = active === c.code;
          return (
            <button
              key={c.code}
              type="button"
              onClick={() => s.updateSettings({ currency: c.code as CurrencyCode })}
              className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors ${
                isActive ? "bg-volt/15" : "hover:bg-olive-bg/60"
              }`}
            >
              <span className={`w-9 h-9 rounded-full flex items-center justify-center text-[14px] font-bold shrink-0 ${isActive ? "bg-volt text-text-dark" : "bg-olive-bg text-text-muted"}`}>
                {c.symbol}
              </span>
              <span className="flex-1 min-w-0 text-start">
                <span className={`block text-[12px] font-bold ${isActive ? "text-volt" : "text-text-primary"}`}>
                  {c.code}
                </span>
                <span className="block text-[9px] text-text-dim">{c.name}</span>
              </span>
              <span className="text-[10px] text-text-dim tabular-nums num-ltr shrink-0">
                {c.rate === 1 ? "base" : `${c.rate.toFixed(2)}/${"$"}`}
              </span>
              {isActive && (
                <span className="w-5 h-5 rounded-full bg-volt flex items-center justify-center shrink-0">
                  <Check size={12} className="text-text-dark" strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </Card>

      {/* Live sample row */}
      <Card className="flex items-center justify-between">
        <p className="text-[11px] text-text-muted">{t("appsettings.sample")}</p>
        <p className="text-[14px] font-bold text-volt tabular-nums num-ltr">
          {meta.symbol}
          {fmtAmount(10)}
        </p>
      </Card>

      {/* ---- Reset demo ---- */}
      <Card className="space-y-2.5">
        <p className="text-[13px] font-bold text-text-primary">{t("appsettings.resetDemo")}</p>
        <p className="text-[10px] text-text-dim">{t("appsettings.resetDemoHint")}</p>
        <button
          type="button"
          onClick={() => s.resetDemoBalance()}
          className="w-full rounded-full bg-red-loss/15 border border-red-loss/40 py-2.5 text-[12px] font-bold text-red-loss"
        >
          {t("common.reset")}
        </button>
      </Card>

      <p className="text-center text-[10px] text-text-dim">
        {t("appsettings.version")} 1.1.0
      </p>
    </SubPage>
  );
}
