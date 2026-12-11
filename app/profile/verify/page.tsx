"use client";

import { useEffect, useRef, useState } from "react";
import { BadgeCheck, Clock3, FileWarning, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { Card, Field, SubPage, inputClass } from "@/components/SubPage";
import { useT } from "@/lib/app-messages";
import { useStore, type KycStatus } from "@/lib/store";

type DocType = "nid" | "passport";

interface Uploads {
  front: string | null;
  back: string | null;
}

export default function IdentityVerificationPage() {
  const t = useT();
  const s = useStore();
  const status: KycStatus = s.settings.kycStatus;
  const [docType, setDocType] = useState<DocType>("nid");
  const [realName, setRealName] = useState("");
  const [idNumber, setIdNumber] = useState("");
  const [uploads, setUploads] = useState<Uploads>({ front: null, back: null });
  const [error, setError] = useState<string | null>(null);
  const frontRef = useRef<HTMLInputElement>(null);
  const backRef = useRef<HTMLInputElement>(null);

  /* Revoke object URLs when leaving. */
  useEffect(() => () => {
    if (uploads.front) URL.revokeObjectURL(uploads.front);
    if (uploads.back) URL.revokeObjectURL(uploads.back);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pick = (side: keyof Uploads, file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setUploads((prev) => {
      if (prev[side]) URL.revokeObjectURL(prev[side]!);
      return { ...prev, [side]: url };
    });
  };

  const submit = () => {
    setError(null);
    if (!realName.trim() || !idNumber.trim()) {
      setError(t("verify.needFields"));
      return;
    }
    if (!uploads.front || !uploads.back) {
      setError(t("verify.needBoth"));
      return;
    }
    s.updateSettings({ kycStatus: "pending", kycVerified: false });
    s.showToast(t("verify.submittedMsg"), "success");
    window.setTimeout(() => {
      s.updateSettings({ kycStatus: "verified", kycVerified: true });
      s.pushNotification({
        title: "KYC verified",
        description: "Your identity documents were approved. Withdrawals unlocked.",
      });
      s.showToast(t("verify.verifiedMsg"), "success");
    }, 2200);
  };

  const statusBadge = {
    unverified: { icon: FileWarning, label: t("common.unverified"), tone: "text-text-muted", ring: "ring-border" },
    pending: { icon: Clock3, label: t("common.pending"), tone: "text-cream", ring: "ring-cream/40" },
    verified: { icon: BadgeCheck, label: t("common.verified"), tone: "text-volt", ring: "ring-volt/50" },
  }[status];
  const BadgeIcon = statusBadge.icon;

  return (
    <SubPage title={t("verify.title")} subtitle={t("verify.subtitle")}>
      <Card>
        <div className="flex items-center gap-3">
          <span className={`w-10 h-10 rounded-full bg-olive-bg ring-1 ${statusBadge.ring} flex items-center justify-center`}>
            <BadgeIcon size={18} className={statusBadge.tone} />
          </span>
          <div>
            <p className="text-[11px] text-text-muted">{t("verify.statusLabel")}</p>
            <p className={`text-[14px] font-bold ${statusBadge.tone}`}>{statusBadge.label}</p>
          </div>
          {status === "pending" && (
            <motion.span
              aria-hidden
              className="ml-auto w-2 h-2 rounded-full bg-cream"
              animate={{ opacity: [1, 0.2, 1] }}
              transition={{ duration: 1.1, repeat: Infinity }}
            />
          )}
        </div>
      </Card>

      {status !== "verified" ? (
        <>
          <Card className="space-y-3.5">
            <div>
              <span className="text-[11px] font-semibold text-text-muted">{t("verify.docType")}</span>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(["nid", "passport"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDocType(d)}
                    className={`rounded-xl py-2.5 text-[12px] font-semibold border transition-colors ${
                      docType === d
                        ? "bg-volt text-text-dark border-volt"
                        : "bg-olive-bg/70 text-text-muted border-border"
                    }`}
                  >
                    {d === "nid" ? t("verify.nid") : t("verify.passport")}
                  </button>
                ))}
              </div>
            </div>
            <Field label={t("verify.realName")}>
              <input className={inputClass} value={realName} placeholder={t("verify.realNamePh")} onChange={(e) => setRealName(e.target.value)} />
            </Field>
            <Field label={t("verify.idNumber")}>
              <input className={inputClass} value={idNumber} placeholder={t("verify.idNumberPh")} inputMode="numeric" onChange={(e) => setIdNumber(e.target.value)} />
            </Field>
          </Card>

          <div className="grid grid-cols-2 gap-3">
            {(["front", "back"] as const).map((side) => (
              <Card key={side} className="p-3">
                <p className="text-[11px] font-semibold text-text-muted">{side === "front" ? t("verify.front") : t("verify.back")}</p>
                <div className="mt-2 aspect-[1.6/1] rounded-xl bg-olive-bg overflow-hidden border border-border flex items-center justify-center">
                  {uploads[side] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={uploads[side]!} alt={side} className="w-full h-full object-cover" />
                  ) : (
                    <ShieldCheck size={22} className="text-text-dim" />
                  )}
                </div>
                <input ref={side === "front" ? frontRef : backRef} type="file" accept="image/*" className="hidden" onChange={(e) => pick(side, e.target.files?.[0])} />
                <button
                  type="button"
                  onClick={() => (side === "front" ? frontRef.current?.click() : backRef.current?.click())}
                  className="mt-2 w-full rounded-full bg-olive-bg py-2 text-[11px] font-semibold text-text-primary border border-border"
                >
                  {uploads[side] ? t("verify.retake") : t("verify.choosePhoto")}
                </button>
                <p className="mt-1.5 text-[9px] text-text-dim leading-snug">
                  {side === "front" ? t("verify.frontHint") : t("verify.backHint")}
                </p>
              </Card>
            ))}
          </div>

          {error ? (
            <p className="rounded-xl bg-red-loss/15 border border-red-loss/40 px-3.5 py-2.5 text-[11px] text-red-loss font-medium">{error}</p>
          ) : null}

          <p className="text-[10px] text-text-dim px-1">{t("verify.note")}</p>

          <button
            type="button"
            onClick={submit}
            disabled={status === "pending"}
            className="w-full rounded-2xl bg-volt py-3.5 text-[14px] font-bold text-text-dark transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {status === "pending" ? t("common.pending") : t("verify.submit")}
          </button>
        </>
      ) : (
        <Card className="flex items-center gap-3">
          <BadgeCheck size={26} className="text-volt shrink-0" />
          <p className="text-[13px] font-semibold text-text-primary">{t("verify.verifiedMsg")}</p>
        </Card>
      )}
    </SubPage>
  );
}
