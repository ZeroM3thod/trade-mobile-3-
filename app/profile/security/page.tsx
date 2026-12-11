"use client";

import { useEffect, useState } from "react";
import { KeyRound, Laptop, Lock, ShieldCheck, Smartphone } from "lucide-react";
import { AnimatedQrCode } from "@/components/motion/qr-code";
import { OTPInput } from "@/components/motion/otp-input";
import { Switch } from "@/components/motion/switch";
import { Card, Field, SubPage, inputClass } from "@/components/SubPage";
import { useT } from "@/lib/app-messages";
import {
  formatSecret,
  generateTotpSecret,
  otpauthUri,
  secondsRemaining,
  totp,
  verifyTotp,
} from "@/lib/totp";
import { useStore } from "@/lib/store";

interface SessionRow {
  id: string;
  device: string;
  where: string;
  current: boolean;
}

export default function AccountSecurityPage() {
  const t = useT();
  const s = useStore();
  const enabled = s.settings.twofaEnabled;

  /* ---- 2FA setup flow ---- */
  const [setupOpen, setSetupOpen] = useState(false);
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [codeStatus, setCodeStatus] = useState<"idle" | "success" | "error">("idle");
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(iv);
  }, []);

  const startSetup = () => {
    const generated = generateTotpSecret();
    setSecret(generated);
    setCode("");
    setCodeStatus("idle");
    setSetupOpen(true);
  };

  const fillDemo = async () => {
    const current = await totp(secret);
    setCode(current);
    setCodeStatus("idle");
  };

  const confirmCode = async () => {
    const ok = await verifyTotp(secret, code);
    if (!ok) {
      setCodeStatus("error");
      return;
    }
    setCodeStatus("success");
    window.setTimeout(() => {
      s.updateSettings({ twofaEnabled: true });
      setSetupOpen(false);
      s.showToast(t("security.enabledMsg"), "success");
    }, 700);
  };

  /* ---- password change ---- */
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState<string | null>(null);

  const changePassword = () => {
    setPwError(null);
    if (newPw.length < 8) {
      setPwError(t("security.pwShort"));
      return;
    }
    if (newPw !== confirmPw) {
      setPwError(t("security.pwMismatch"));
      return;
    }
    setCurrentPw("");
    setNewPw("");
    setConfirmPw("");
    s.showToast(t("security.pwChanged"), "success");
  };

  /* ---- sessions ---- */
  const [sessions, setSessions] = useState<SessionRow[]>([
    { id: "cur", device: "Chrome · Android", where: "Dhaka, Bangladesh", current: true },
    { id: "s2", device: "Safari · iPhone 15", where: "Dhaka, Bangladesh", current: false },
    { id: "s3", device: "Chrome · Windows", where: "Chattogram, Bangladesh", current: false },
  ]);
  const revoke = (id: string) => {
    setSessions((prev) => prev.filter((row) => row.id !== id));
    s.showToast(t("security.revoked"), "info");
  };

  return (
    <SubPage title={t("security.title")} subtitle={t("security.subtitle")}>
      {/* ---- 2FA ---- */}
      <Card>
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-olive-bg ring-1 ring-border flex items-center justify-center">
            <ShieldCheck size={18} className={enabled ? "text-volt" : "text-text-muted"} />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-bold text-text-primary">{t("security.twoFa")}</p>
            <p className="text-[10px] text-text-dim leading-snug mt-0.5">{t("security.twoFaHint")}</p>
          </div>
          <Switch
            checked={enabled}
            onCheckedChange={(v) => {
              if (!v) {
                s.updateSettings({ twofaEnabled: false });
                s.showToast(t("security.disabledMsg"), "info");
              } else {
                startSetup();
              }
            }}
            ariaLabel={t("security.twoFa")}
          />
        </div>

        {enabled ? (
          <p className="mt-3 rounded-xl bg-volt/10 border border-volt/30 px-3 py-2 text-[11px] font-semibold text-volt">
            {t("profile.twoFaOn")}
          </p>
        ) : setupOpen ? (
          <div className="mt-4 space-y-3.5">
            <div>
              <p className="text-[12px] font-bold text-text-primary">{t("security.scanKey")}</p>
              <p className="text-[10px] text-text-dim mt-0.5">{t("security.scanKeyHint")}</p>
              <div className="mt-2.5 flex justify-center">
                <AnimatedQrCode
                  value={otpauthUri(secret, s.settings.profile.email)}
                  shown
                  size={168}
                  ink="#232B18"
                  paper="#EDF1E6"
                  variant="swarm"
                />
              </div>
              <p className="mt-2.5 rounded-xl bg-olive-bg px-3 py-2 text-center font-mono text-[13px] font-bold tracking-widest text-volt tabular-nums num-ltr">
                {formatSecret(secret)}
              </p>
            </div>
            <div>
              <p className="text-[12px] font-bold text-text-primary">{t("security.enterCode")}</p>
              <div className="mt-2.5 flex justify-center">
                <OTPInput
                  value={code}
                  onChange={(v) => {
                    setCode(v);
                    setCodeStatus("idle");
                  }}
                  onComplete={() => confirmCode()}
                  status={codeStatus}
                  successMessage={t("common.done")}
                  errorMessage={t("security.wrongCode")}
                />
              </div>
              <div className="mt-2 flex items-center justify-between px-1">
                <p className="text-[10px] text-text-dim">{t("security.testHint")}</p>
                <span className="text-[11px] font-bold text-cream tabular-nums num-ltr">{secondsRemaining(now)}s</span>
              </div>
              <button
                type="button"
                onClick={fillDemo}
                className="mt-2 w-full rounded-full bg-olive-bg border border-border py-2.5 text-[11px] font-semibold text-cream"
              >
                {t("security.testFill")}
              </button>
              <button
                type="button"
                onClick={() => confirmCode()}
                disabled={code.length !== 6}
                className="mt-2 w-full rounded-full bg-volt py-3 text-[13px] font-bold text-text-dark disabled:opacity-50 transition-transform active:scale-[0.98]"
              >
                {t("security.verify")}
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={startSetup}
            className="mt-3 w-full rounded-full bg-volt py-3 text-[13px] font-bold text-text-dark transition-transform active:scale-[0.98]"
          >
            {t("security.setup")}
          </button>
        )}
      </Card>

      {/* ---- Password ---- */}
      <Card className="space-y-3.5">
        <div className="flex items-center gap-2">
          <Lock size={16} className="text-text-muted" />
          <p className="text-[13px] font-bold text-text-primary">{t("security.password")}</p>
        </div>
        <Field label={t("security.currentPw")}>
          <input type="password" className={inputClass} value={currentPw} onChange={(e) => setCurrentPw(e.target.value)} autoComplete="current-password" />
        </Field>
        <Field label={t("security.newPw")}>
          <input type="password" className={inputClass} value={newPw} onChange={(e) => setNewPw(e.target.value)} autoComplete="new-password" />
        </Field>
        <Field label={t("security.confirmPw")}>
          <input type="password" className={inputClass} value={confirmPw} onChange={(e) => setConfirmPw(e.target.value)} autoComplete="new-password" />
        </Field>
        {pwError ? <p className="text-[11px] text-red-loss font-medium">{pwError}</p> : null}
        <button
          type="button"
          onClick={changePassword}
          className="w-full rounded-full bg-olive-bg border border-border py-2.5 text-[12px] font-bold text-text-primary"
        >
          {t("security.changePw")}
        </button>
      </Card>

      {/* ---- Sessions ---- */}
      <Card>
        <div className="flex items-center gap-2">
          <KeyRound size={16} className="text-text-muted" />
          <p className="text-[13px] font-bold text-text-primary">{t("security.sessions")}</p>
        </div>
        <p className="text-[10px] text-text-dim mt-0.5">{t("security.sessionsHint")}</p>
        <div className="mt-3 space-y-2">
          {sessions.map((row) => (
            <div key={row.id} className="flex items-center gap-3 rounded-xl bg-olive-bg/70 px-3 py-2.5">
              {row.current ? <Smartphone size={16} className="text-volt shrink-0" /> : <Laptop size={16} className="text-text-muted shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="text-[12px] font-semibold text-text-primary">
                  {row.device}
                  {row.current ? <span className="ml-2 text-[9px] font-bold text-volt">{t("security.sessionNow")}</span> : null}
                </p>
                <p className="text-[10px] text-text-dim">{row.where}</p>
              </div>
              {!row.current && (
                <button type="button" onClick={() => revoke(row.id)} className="rounded-full bg-red-loss/15 border border-red-loss/40 px-3 py-1.5 text-[10px] font-bold text-red-loss">
                  {t("security.revoke")}
                </button>
              )}
            </div>
          ))}
        </div>
      </Card>
    </SubPage>
  );
}
