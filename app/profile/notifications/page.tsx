"use client";

import { useState } from "react";
import { Switch } from "@/components/motion/switch";
import { Card, SubPage } from "@/components/SubPage";
import { useT } from "@/lib/app-messages";
import { useStore } from "@/lib/store";
import { fmtDate } from "@/lib/store";

export default function NotificationsPage() {
  const t = useT();
  const s = useStore();
  const [quietFrom, setQuietFrom] = useState("23:00");
  const [quietTo, setQuietTo] = useState("07:00");

  const sendTest = () => {
    s.pushNotification({
      title: "Test notification",
      description: t("notifpage.testPushSent"),
    });
    s.showToast(t("notifpage.testPushSent"), "success");
  };

  return (
    <SubPage title={t("notifpage.title")} subtitle={t("notifpage.subtitle")}>
      <Card className="divide-y divide-border/40">
        <Row label={t("notifpage.tradeResults")} hint={t("notifpage.tradeResultsHint")} checked={s.settings.notifyTradeResults} onChange={(v) => s.updateSettings({ notifyTradeResults: v })} />
        <Row label={t("notifpage.money")} hint={t("notifpage.moneyHint")} checked={s.settings.notifyMoney} onChange={(v) => s.updateSettings({ notifyMoney: v })} />
        <Row label={t("notifpage.referral")} hint={t("notifpage.referralHint")} checked={s.settings.notifyReferral} onChange={(v) => s.updateSettings({ notifyReferral: v })} />
        <Row label={t("notifpage.promotions")} hint={t("notifpage.promotionsHint")} checked={s.settings.notifyPromotions} onChange={(v) => s.updateSettings({ notifyPromotions: v })} />
      </Card>

      {/* Quiet hours */}
      <Card>
        <p className="text-[13px] font-bold text-text-primary">{t("notifpage.quietHours")}</p>
        <p className="text-[10px] text-text-dim mt-0.5">{t("notifpage.quietHint")}</p>
        <div className="mt-3 flex items-center gap-3">
          <label className="flex-1">
            <span className="text-[10px] font-semibold text-text-muted">{t("notifpage.quietFrom")}</span>
            <input
              type="time"
              value={quietFrom}
              onChange={(e) => setQuietFrom(e.target.value)}
              className="mt-1 w-full rounded-xl bg-olive-bg/70 border border-border px-3 py-2 text-[13px] text-text-primary num-ltr"
            />
          </label>
          <label className="flex-1">
            <span className="text-[10px] font-semibold text-text-muted">{t("notifpage.quietTo")}</span>
            <input
              type="time"
              value={quietTo}
              onChange={(e) => setQuietTo(e.target.value)}
              className="mt-1 w-full rounded-xl bg-olive-bg/70 border border-border px-3 py-2 text-[13px] text-text-primary num-ltr"
            />
          </label>
        </div>
      </Card>

      <button
        type="button"
        onClick={sendTest}
        className="w-full rounded-2xl bg-olive-card border border-border py-3.5 text-[13px] font-bold text-cream"
      >
        {t("notifpage.testPush")}
      </button>

      {/* History */}
      <div>
        <div className="flex items-center justify-between px-1">
          <p className="text-[13px] font-bold text-text-primary">{t("notifpage.history")}</p>
          <button type="button" onClick={s.markAllRead} className="text-[11px] font-semibold text-volt">
            {t("notifpage.markAllRead")}
          </button>
        </div>
        <div className="mt-2.5 space-y-2">
          {s.notifications.length === 0 ? (
            <Card>
              <p className="text-center text-[12px] text-text-muted py-4">{t("notifpage.empty")}</p>
            </Card>
          ) : (
            s.notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-3.5 ${
                  n.read ? "bg-olive-card/40 border-border/40" : "bg-olive-card border-volt/25"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12px] font-semibold text-text-primary">{n.title}</p>
                  {!n.read && <span className="mt-1 w-2 h-2 rounded-full bg-volt shrink-0" />}
                </div>
                {n.description ? <p className="text-[11px] text-text-muted mt-1 leading-snug">{n.description}</p> : null}
                <p className="text-[9px] text-text-dim mt-1.5 tabular-nums num-ltr">{fmtDate(n.createdAt)}</p>
              </div>
            ))
          )}
        </div>
      </div>
    </SubPage>
  );
}

function Row({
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
