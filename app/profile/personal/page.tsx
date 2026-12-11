"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { Card, Field, SubPage, inputClass } from "@/components/SubPage";
import { useT } from "@/lib/app-messages";
import { useStore } from "@/lib/store";

const COUNTRIES = ["Bangladesh", "India", "United Kingdom", "United States", "United Arab Emirates", "Saudi Arabia", "Spain", "Other"];

export default function PersonalInfoPage() {
  const t = useT();
  const s = useStore();
  const [draft, setDraft] = useState(s.settings.profile);

  /* Re-sync the draft when the store profile changes elsewhere. */
  useEffect(() => {
    setDraft(s.settings.profile);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.settings.profile]);

  const set = (patch: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...patch }));
  const initials = draft.name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");

  const save = () => {
    if (!draft.name.trim()) {
      s.showToast(t("common.required"), "error");
      return;
    }
    s.updateSettings({ profile: draft });
    s.showToast(t("personal.savedMsg"), "success");
  };

  return (
    <SubPage title={t("personal.title")} subtitle={t("personal.subtitle")}>
      <Card>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#5a6b4a] to-[#2a3a20] ring-2 ring-cream/90 flex items-center justify-center text-cream text-base font-bold">
            {initials || "TH"}
          </div>
          <p className="text-[11px] text-text-dim flex-1">{t("personal.avatarHint")}</p>
        </div>
      </Card>

      <Card className="space-y-3.5">
        <Field label={t("personal.name")}>
          <input className={inputClass} value={draft.name} placeholder={t("personal.namePh")} onChange={(e) => set({ name: e.target.value })} />
        </Field>
        <Field label={t("personal.dob")}>
          <input type="date" className={inputClass} value={draft.dob} onChange={(e) => set({ dob: e.target.value })} />
        </Field>
        <Field label={t("personal.country")}>
          <select className={inputClass} value={draft.country} onChange={(e) => set({ country: e.target.value })}>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </Field>
        <Field label={t("personal.phone")}>
          <input type="tel" className={inputClass} value={draft.phone} placeholder={t("personal.phonePh")} onChange={(e) => set({ phone: e.target.value })} />
        </Field>
        <Field label={t("personal.email")}>
          <input type="email" className={inputClass} value={draft.email} placeholder={t("personal.emailPh")} onChange={(e) => set({ email: e.target.value })} />
        </Field>
        <Field label={`${t("personal.address")} (${t("common.optional")})`}>
          <input className={inputClass} value={draft.address} placeholder={t("personal.addressPh")} onChange={(e) => set({ address: e.target.value })} />
        </Field>
      </Card>

      <button
        type="button"
        onClick={save}
        className="w-full rounded-2xl bg-volt py-3.5 text-[14px] font-bold text-text-dark flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
      >
        <Save size={16} />
        {t("common.save")}
      </button>
    </SubPage>
  );
}
