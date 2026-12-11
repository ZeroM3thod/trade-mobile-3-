"use client";

import { useState } from "react";
import { Switch } from "@/components/motion/switch";
import { Card, SubPage } from "@/components/SubPage";
import { useT } from "@/lib/app-messages";
import { useStore, type Duration } from "@/lib/store";
import { fmtWithSymbol } from "@/lib/currency";

const DURATIONS: Duration[] = [5, 10, 20];
const AMOUNT_CHIPS = [5, 10, 25, 50, 100];

export default function TradingSettingsPage() {
  const t = useT();
  const s = useStore();
  const [amount, setAmount] = useState(s.settings.defaultAmount);
  const [savedTick, setSavedTick] = useState(0);

  const apply = (patch: Parameters<typeof s.updateSettings>[0]) => {
    s.updateSettings(patch);
    s.showToast(t("trading.savedMsg"), "success");
    setSavedTick((n) => n + 1);
  };
  void savedTick;

  return (
    <SubPage title={t("trading.title")} subtitle={t("trading.subtitle")}>
      {/* Default amount */}
      <Card>
        <p className="text-[13px] font-bold text-text-primary">{t("trading.defaultAmount")}</p>
        <p className="text-[10px] text-text-dim mt-0.5">{t("trading.defaultAmountHint")}</p>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={() => setAmount((a) => Math.max(1, a - 5))}
            className="w-10 h-10 rounded-full bg-olive-bg border border-border text-text-primary text-lg font-bold"
          >
            −
          </button>
          <div className="flex-1 rounded-xl bg-olive-bg border border-border py-2.5 text-center text-[20px] font-bold text-volt tabular-nums num-ltr">
            {fmtWithSymbol(amount)}
          </div>
          <button
            type="button"
            onClick={() => setAmount((a) => Math.min(5000, a + 5))}
            className="w-10 h-10 rounded-full bg-olive-bg border border-border text-text-primary text-lg font-bold"
          >
            +
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {AMOUNT_CHIPS.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setAmount(chip)}
              className={`rounded-full px-3.5 py-1.5 text-[11px] font-semibold border ${
                amount === chip ? "bg-volt text-text-dark border-volt" : "bg-olive-bg text-text-muted border-border"
              }`}
            >
              {fmtWithSymbol(chip, 0)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => apply({ defaultAmount: amount })}
            className="rounded-full bg-volt px-4 py-1.5 text-[11px] font-bold text-text-dark"
          >
            {t("common.save")}
          </button>
        </div>
      </Card>

      {/* Default duration */}
      <Card>
        <p className="text-[13px] font-bold text-text-primary">{t("trading.defaultDuration")}</p>
        <p className="text-[10px] text-text-dim mt-0.5">{t("trading.durationHint")}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => apply({ defaultDuration: d })}
              className={`rounded-xl py-3 text-[13px] font-bold border transition-colors ${
                s.settings.defaultDuration === d
                  ? "bg-volt text-text-dark border-volt"
                  : "bg-olive-bg text-text-muted border-border"
              }`}
            >
              {d} {t("common.minutes")}
            </button>
          ))}
        </div>
      </Card>

      {/* Toggles */}
      <Card className="divide-y divide-border/40">
        <ToggleRow
          label={t("trading.confirmTrades")}
          hint={t("trading.confirmHint")}
          checked={s.settings.tradeConfirmation}
          onChange={(v) => apply({ tradeConfirmation: v })}
        />
        <ToggleRow
          label={t("trading.soundSettle")}
          hint={t("trading.soundSettleHint")}
          checked={s.settings.soundOnSettle}
          onChange={(v) => apply({ soundOnSettle: v })}
        />
        <ToggleRow
          label={t("trading.priceAlerts")}
          hint={t("trading.priceAlertsHint")}
          checked={s.settings.priceAlerts}
          onChange={(v) => apply({ priceAlerts: v })}
        />
        <ToggleRow
          label={t("trading.quickChips")}
          hint={t("trading.quickChipsHint")}
          checked
          onChange={() => s.showToast(t("trading.quickChipsHint"), "info")}
        />
      </Card>
    </SubPage>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
      <div className="flex-1 min-w-0">
        <p className="text-[12px] font-semibold text-text-primary">{label}</p>
        <p className="text-[10px] text-text-dim mt-0.5">{hint}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} ariaLabel={label} />
    </div>
  );
}
