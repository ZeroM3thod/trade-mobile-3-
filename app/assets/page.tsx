"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownToLine, ArrowUpFromLine, ChevronRight, Download,
  Gift, Landmark, RotateCcw, ShieldCheck, Smartphone, TrendingUp, Wallet,
} from "lucide-react";
import { AppShell, PageSkeleton } from "@/components/AppShell";
import { BottomSheet } from "@/components/motion/bottom-sheet";
import { OTPInput } from "@/components/motion/otp-input";
import { AnimatedQrCode } from "@/components/motion/qr-code";
import { useStore, fmtMoney, fmtDate, type Transaction, type TxType } from "@/lib/store";
import { fmtWithSymbol } from "@/lib/currency";

/* Deposit methods — admin-configured per country (Bangladesh profile). */
const DEPOSIT_METHODS = [
  { id: "bkash", name: "bKash", icon: <Smartphone size={16} className="text-volt" />, min: 5, max: 50000, feePct: 0, time: "Instant", kind: "gateway" },
  { id: "nagad", name: "Nagad", icon: <Smartphone size={16} className="text-volt" />, min: 5, max: 50000, feePct: 0, time: "Instant", kind: "gateway" },
  { id: "card", name: "Bank card", icon: <Landmark size={16} className="text-volt" />, min: 10, max: 100000, feePct: 1.5, time: "Up to 1 hour", kind: "gateway" },
  { id: "usdt", name: "USDT · TRC20", icon: <Wallet size={16} className="text-volt" />, min: 10, max: 1000000, feePct: 0, time: "3 network confirmations", kind: "crypto" },
];

const WITHDRAW_METHODS = [
  { id: "bkash", name: "bKash · 01***442", label: "bKash", min: 10, max: 25000, feePct: 0.9 },
  { id: "nagad", name: "Nagad · 01***773", label: "Nagad", min: 10, max: 25000, feePct: 0.9 },
  { id: "bank", name: "City Bank ****8841", label: "Bank transfer", min: 20, max: 100000, feePct: 0 },
];

const TYPE_FILTERS: { id: "all" | TxType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "deposit", label: "Deposits" },
  { id: "withdrawal", label: "Withdrawals" },
  { id: "trade-stake", label: "Trades" },
  { id: "referral", label: "Referral" },
];

const CRYPTO_ADDRESS = "TWd6yzF8QzKbNk9GhR3VWnTQjq2XU1Leb";

export default function WalletPage() {
  return (
    <Suspense fallback={null}>
      <WalletInner />
    </Suspense>
  );
}

function WalletInner() {
  const s = useStore();
  const params = useSearchParams();
  const [flow, setFlow] = useState<null | "deposit" | "withdraw">(null);
  const [detail, setDetail] = useState<Transaction | null>(null);
  const [typeFilter, setTypeFilter] = useState<(typeof TYPE_FILTERS)[number]["id"]>("all");
  const [range, setRange] = useState<"all" | "7d" | "30d">("all");

  /* deep links: ?flow=deposit | withdraw */
  useEffect(() => {
    const f = params.get("flow");
    if (f === "deposit" || f === "withdraw") {
      setFlow(f);
      window.history.replaceState(null, "", "/assets");
    }
  }, [params]);

  const total = s.available + s.inTrades;
  const hide = s.balanceHidden;
  const m = (v: number) => (hide ? "••••" : `${fmtWithSymbol(v)}`);

  const filtered = useMemo(() => s.transactions.filter((t) => t.accountId === s.accountId).filter((t) => {
    if (typeFilter === "all") return true;
    if (typeFilter === "trade-stake") return t.type === "trade-stake" || t.type === "trade-payout" || t.type === "refund";
    return t.type === typeFilter;
  }).filter((t) => {
    if (range === "all") return true;
    const cutoff = Date.now() - (range === "7d" ? 7 : 30) * 24 * 3600_000;
    return t.createdAt >= cutoff;
  }), [s.transactions, s.accountId, typeFilter, range]);

  const exportCsv = () => {
    const header = "date,type,title,amount,status,reference";
    const rows = filtered.map((t) => [new Date(t.createdAt).toISOString(), t.type, `"${t.title}"`, t.amount, t.status, t.reference].join(","));
    const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `transactions-${range}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    s.showToast("CSV exported", "success");
  };

  const iconFor = (t: Transaction) => {
    const cls = "w-9 h-9 rounded-full flex items-center justify-center shrink-0";
    switch (t.type) {
      case "deposit": return <div className={`${cls} bg-volt/15`}><ArrowDownToLine size={15} className="text-volt" /></div>;
      case "withdrawal": return <div className={`${cls} bg-red-loss/15`}><ArrowUpFromLine size={15} className="text-red-loss" /></div>;
      case "trade-stake": return <div className={`${cls} bg-olive-bg/60`}><TrendingUp size={15} className="text-text-muted" /></div>;
      case "trade-payout": return <div className={`${cls} bg-volt/15`}><ArrowDownToLine size={15} className="text-volt" /></div>;
      case "refund": return <div className={`${cls} bg-cream/10`}><RotateCcw size={15} className="text-cream" /></div>;
      case "referral": return <div className={`${cls} bg-volt/15`}><Gift size={15} className="text-volt" /></div>;
    }
  };

  if (!s.ready) {
    return (
      <AppShell active={1} headerSubtitle="Wallet">
        <PageSkeleton rows={7} />
      </AppShell>
    );
  }

  return (
    <AppShell active={1} headerSubtitle="Wallet">
      {/* 1 — Balance breakdown card */}
      <div className="px-5">
        <div className="rounded-[22px] bg-olive-card border border-cream/8 p-5">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] text-text-muted font-medium uppercase tracking-wide">Total balance</span>
            <span className="text-[11px] text-text-muted tabular-nums num-ltr">≈ {fmtWithSymbol(total, 0)}</span>
          </div>
          <div className="text-[32px] leading-tight font-bold text-text-primary tabular-nums mt-1">{m(total)}</div>

          <div className="mt-4 rounded-2xl bg-olive-bg/50 divide-y divide-border/40 overflow-hidden">
            <Row label="Available" value={m(s.available)} />
            <Row label="In trades" value={m(s.inTrades)} href="/stock?tab=open" />
            <Row label="Pending withdrawal" value={m(s.pendingWithdrawal)} />
            <Row label="Referral earnings (lifetime)" value={m(s.referral.lifetimeEarned)} href="/refer" accent />
          </div>
        </div>

        {/* quick actions */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            onClick={() => setFlow("deposit")}
            disabled={s.accountId === "demo"}
            className="rounded-2xl bg-volt text-text-dark py-3.5 flex items-center justify-center gap-2 text-[14px] font-semibold shadow-[0_6px_18px_-6px_rgba(201,245,58,0.5)] disabled:opacity-40"
          >
            <ArrowDownToLine size={16} /> Deposit
          </button>
          <button
            onClick={() => setFlow("withdraw")}
            className="rounded-2xl bg-cream text-text-dark py-3.5 flex items-center justify-center gap-2 text-[14px] font-semibold"
          >
            <ArrowUpFromLine size={16} /> Withdraw
          </button>
        </div>
        {s.accountId === "demo" && (
          <p className="mt-2 text-[11px] text-text-dim text-center">
            Demo account — deposits are disabled. <button onClick={() => s.setAccountId("real")} className="text-volt font-semibold">Switch to Real</button>
          </p>
        )}
      </div>

      {/* 4 — Transaction history */}
      <div className="px-5 mt-5 mb-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[16px] font-bold text-text-primary">Transactions</h2>
          <button onClick={exportCsv} className="flex items-center gap-1 text-[12px] text-volt font-semibold">
            <Download size={13} /> Export CSV
          </button>
        </div>

        {/* type filter pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 -mx-1 px-1">
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setTypeFilter(f.id)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-semibold border ${
                typeFilter === f.id ? "bg-volt text-text-dark border-volt" : "bg-olive-card text-text-muted border-border"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
        {/* date range */}
        <div className="flex gap-2 mb-3">
          {(["7d", "30d", "all"] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`rounded-full px-3 py-1 text-[11px] font-medium border ${
                range === r ? "bg-olive-card2 text-text-primary border-cream/20" : "bg-olive-card/60 text-text-dim border-transparent"
              }`}
            >
              {r === "all" ? "All time" : r === "7d" ? "Last 7 days" : "Last 30 days"}
            </button>
          ))}
        </div>

        <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40">
          {filtered.length === 0 && (
            <div className="px-4 py-8 text-center text-[12px] text-text-muted">No transactions in this filter</div>
          )}
          {filtered.slice(0, 30).map((t) => (
            <button key={t.id} onClick={() => setDetail(t)} className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-olive-card2">
              {iconFor(t)}
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-text-primary truncate">{t.title}</div>
                <div className="text-[10px] text-text-muted">{fmtDate(t.createdAt)}</div>
              </div>
              <div className="text-right shrink-0">
                <div className={`text-[13px] font-bold tabular-nums ${t.amount >= 0 ? "text-volt" : "text-text-primary"}`}>
                  {t.amount >= 0 ? "+" : "−"}{hide ? "••" : `${fmtWithSymbol(Math.abs(t.amount))}`}
                </div>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold capitalize ${
                  t.status === "completed" ? "bg-volt/15 text-volt" : t.status === "pending" ? "bg-cream/10 text-cream" : "bg-red-loss/15 text-red-loss"
                }`}>
                  {t.status}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      <DepositSheet open={flow === "deposit"} onClose={() => setFlow(null)} />
      <WithdrawSheet open={flow === "withdraw"} onClose={() => setFlow(null)} />
      <TxDetailSheet tx={detail} onClose={() => setDetail(null)} />
    </AppShell>
  );
}

function Row({ label, value, href, accent }: { label: string; value: string; href?: string; accent?: boolean }) {
  if (href) {
    return (
      <Link href={href} className="block active:bg-olive-card2">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="text-[12px] text-text-muted">{label}</span>
          <span className="flex items-center gap-1">
            <span className={`text-[13px] font-semibold tabular-nums ${accent ? "text-volt" : "text-text-primary"}`}>{value}</span>
            <ChevronRight size={13} className="text-text-dim" />
          </span>
        </div>
      </Link>
    );
  }
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <span className="text-[12px] text-text-muted">{label}</span>
      <span className={`text-[13px] font-semibold tabular-nums ${accent ? "text-volt" : "text-text-primary"}`}>{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Deposit flow — 4 steps                                              */
/* ------------------------------------------------------------------ */

function DepositSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore();
  const [step, setStep] = useState(0);
  const [method, setMethod] = useState(DEPOSIT_METHODS[0]);
  const [amount, setAmount] = useState(50);

  useEffect(() => {
    if (open) {
      setStep(0);
      setMethod(DEPOSIT_METHODS[0]);
      setAmount(50);
    }
  }, [open]);

  const fee = +(amount * method.feePct / 100).toFixed(2);
  const credited = +(amount - fee).toFixed(2);
  const chips = [10, 25, 50, 100, 500];

  return (
    <BottomSheet
      open={open}
      onOpenChange={(v) => !v && onClose()}
      snapPoints={[0.85]}
      title={step === 3 ? "Deposit status" : "Deposit"}
      description={["Choose a method", "Enter amount", "Instructions", ""][step]}
    >
      <div className="px-1">
        {step < 3 && (
          <div className="flex items-center gap-2 mb-4">
            {["Method", "Amount", "Instructions"].map((label, i) => (
              <div key={label} className="flex items-center gap-2 flex-1">
                <span className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${i <= step ? "bg-volt text-text-dark" : "bg-olive-bg text-text-dim"}`}>{i + 1}</span>
                <span className={`text-[11px] ${i <= step ? "text-text-primary font-semibold" : "text-text-dim"}`}>{label}</span>
                {i < 2 && <span className="flex-1 h-px bg-border" />}
              </div>
            ))}
          </div>
        )}

        {step === 0 && (
          <div className="space-y-2">
            {DEPOSIT_METHODS.map((mt) => (
              <button
                key={mt.id}
                onClick={() => { setMethod(mt); setStep(1); }}
                className={`w-full flex items-center gap-3 rounded-2xl border px-4 py-3.5 text-left ${method.id === mt.id ? "border-volt/50 bg-volt/10" : "border-border bg-olive-card/60"}`}
              >
                <div className="w-9 h-9 rounded-full bg-olive-bg/60 flex items-center justify-center">{mt.icon}</div>
                <div className="flex-1">
                  <div className="text-[13px] font-semibold text-text-primary">{mt.name}</div>
                  <div className="text-[10px] text-text-muted">Min ${mt.min} · Max ${fmtWithSymbol(mt.max, 0)} · {mt.feePct ? `${mt.feePct}% fee` : "No fee"}</div>
                </div>
                <span className="text-[10px] text-text-dim">{mt.time}</span>
              </button>
            ))}
            <p className="text-[10px] text-text-dim pt-1">Methods are configured for your country (Bangladesh). Processing times shown are typical.</p>
          </div>
        )}

        {step === 1 && (
          <div>
            <div className="flex items-center justify-between rounded-2xl bg-olive-card/60 border border-border px-4 py-3">
              <span className="text-[13px] text-text-muted">{method.name}</span>
              <div className="flex items-center gap-2">
                <button onClick={() => setAmount((a) => Math.max(method.min, a - 10))} className="w-8 h-8 rounded-full bg-olive-bg text-text-primary font-bold">−</button>
                <span className="text-[22px] font-bold text-text-primary tabular-nums">$<input
                  value={amount}
                  onChange={(e) => setAmount(Math.max(0, Number(e.target.value.replace(/[^0-9.]/g, "")) || 0))}
                  inputMode="decimal"
                  className="w-16 bg-transparent text-right outline-none tabular-nums"
                /></span>
                <button onClick={() => setAmount((a) => Math.min(method.max, a + 10))} className="w-8 h-8 rounded-full bg-olive-bg text-text-primary font-bold">+</button>
              </div>
            </div>
            <div className="flex gap-2 mt-3">
              {chips.map((c) => (
                <button key={c} onClick={() => setAmount(c)} className={`flex-1 rounded-full py-2 text-[12px] font-semibold border ${amount === c ? "bg-volt text-text-dark border-volt" : "bg-olive-card text-text-muted border-border"}`}>
                  ${c}
                </button>
              ))}
            </div>
            {amount < method.min && <p className="mt-2 text-[11px] text-red-loss">Minimum for {method.name} is ${method.min}</p>}
            {amount > method.max && <p className="mt-2 text-[11px] text-red-loss">Maximum for {method.name} is ${fmtWithSymbol(method.max, 0)}</p>}
            <div className="mt-4 rounded-2xl bg-olive-bg/50 divide-y divide-border/40">
              <div className="flex justify-between px-4 py-2.5 text-[12px]"><span className="text-text-muted">Fee</span><span className="text-text-primary tabular-nums">${fmtWithSymbol(fee)}</span></div>
              <div className="flex justify-between px-4 py-2.5 text-[12px]"><span className="text-text-muted">Credited amount</span><span className="text-volt font-bold tabular-nums">${fmtWithSymbol(credited)}</span></div>
              <div className="flex justify-between px-4 py-2.5 text-[12px]"><span className="text-text-muted">Processing</span><span className="text-text-primary">{method.time}</span></div>
            </div>
            <button
              onClick={() => setStep(2)}
              disabled={amount < method.min || amount > method.max || amount <= 0}
              className="mt-4 w-full rounded-2xl bg-volt text-text-dark py-3.5 text-[14px] font-semibold disabled:opacity-40"
            >
              Continue
            </button>
            <button onClick={() => setStep(0)} className="mt-2 w-full rounded-2xl bg-olive-card/60 border border-border text-text-muted py-3 text-[13px] font-medium">Change method</button>
          </div>
        )}

        {step === 2 && method.kind === "crypto" && (
          <div className="text-center">
            <p className="text-[12px] text-text-muted mb-3">Send USDT on the <span className="text-volt font-semibold">TRC20 network only</span> to this address:</p>
            <div className="rounded-2xl bg-cream p-3 w-max mx-auto">
              <AnimatedQrCode value={CRYPTO_ADDRESS} shown size={168} ink="#232B18" paper="#EDF1E6" variant="scan" />
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-olive-card/60 border border-border px-3 py-2.5">
              <code className="flex-1 text-[10px] text-text-primary truncate">{CRYPTO_ADDRESS}</code>
              <button onClick={() => { navigator.clipboard?.writeText(CRYPTO_ADDRESS); s.showToast("Address copied", "success"); }} className="text-[11px] font-bold text-volt">Copy</button>
            </div>
            <p className="mt-2 text-[10px] text-red-loss">Sending on any other network will result in permanent loss of funds.</p>
            <button onClick={() => { s.deposit(method.name, amount, fee); setStep(3); }} className="mt-3 w-full rounded-2xl bg-volt text-text-dark py-3.5 text-[14px] font-semibold">
              I have sent ${fmtWithSymbol(amount)}
            </button>
          </div>
        )}

        {step === 2 && method.kind === "gateway" && (
          <div>
            <div className="rounded-2xl bg-olive-card/60 border border-border p-4 text-[12px] text-text-muted space-y-2">
              <p>You will be redirected to the {method.name} gateway to approve <span className="text-text-primary font-semibold">${fmtWithSymbol(amount)}</span>.</p>
              <p>Gateway reference: <span className="text-text-primary">GX-{method.id.toUpperCase()}-{Date.now() % 100000}</span></p>
              <p>After approval you land back here automatically. A transaction entry is created immediately as <span className="text-cream">Pending</span>.</p>
            </div>
            <button onClick={() => { s.deposit(method.name, amount, fee); setStep(3); }} className="mt-4 w-full rounded-2xl bg-volt text-text-dark py-3.5 text-[14px] font-semibold">
              Continue to {method.name}
            </button>
          </div>
        )}

        {step === 3 && (
          <div className="text-center py-4">
            {s.accountId === "demo" ? (
              <>
                <p className="text-[15px] font-bold text-red-loss">Deposit unavailable</p>
                <p className="mt-1 text-[12px] text-text-muted">Demo accounts cannot take deposits. Reset the demo balance or switch to Real.</p>
              </>
            ) : (
              <>
                <div className="w-12 h-12 rounded-full bg-volt/15 mx-auto flex items-center justify-center">
                  <ShieldCheck size={24} className="text-volt" />
                </div>
                <p className="mt-3 text-[15px] font-bold text-text-primary">Deposit pending</p>
                <p className="mt-1 text-[12px] text-text-muted">${fmtWithSymbol(amount)} via {method.name} · completes within {method.time.toLowerCase()}.</p>
                <button onClick={onClose} className="mt-4 rounded-full bg-olive-card border border-border text-text-primary text-[13px] font-semibold px-5 py-2.5">
                  View in transactions
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </BottomSheet>
  );
}

/* ------------------------------------------------------------------ */
/* Withdraw flow — gated by KYC + 2FA                                  */
/* ------------------------------------------------------------------ */

function WithdrawSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const s = useStore();
  const [method, setMethod] = useState(WITHDRAW_METHODS[0]);
  const [amount, setAmount] = useState(50);
  const [otp, setOtp] = useState("");
  const [otpStatus, setOtpStatus] = useState<"idle" | "error" | "success">("idle");

  useEffect(() => {
    if (open) {
      setMethod(WITHDRAW_METHODS[0]);
      setAmount(50);
      setOtp("");
      setOtpStatus("idle");
    }
  }, [open]);

  const gateOk = s.settings.kycVerified && s.settings.twofaEnabled;
  const fee = +(amount * method.feePct / 100).toFixed(2);
  const received = +(amount - fee).toFixed(2);
  const valid = amount >= method.min && amount <= Math.min(method.max, s.available) && amount > 0;

  const submit = () => {
    if (otp.length < 6) {
      setOtpStatus("error");
      return;
    }
    const res = s.requestWithdrawal(method.label, amount, fee);
    if (!res.ok) {
      s.showToast(res.reason ?? "Withdrawal failed", "error");
      setOtpStatus("error");
      return;
    }
    setOtpStatus("success");
    window.setTimeout(onClose, 1000);
  };

  return (
    <BottomSheet open={open} onOpenChange={(v) => !v && onClose()} snapPoints={[0.85]} title="Withdraw" description="Available balance is your withdrawal limit">
      <div className="px-1">
        {/* gate */}
        {!gateOk ? (
          <div>
            <p className="text-[13px] font-semibold text-text-primary mb-3">Before your first withdrawal:</p>
            <div className="space-y-2">
              {!s.settings.kycVerified && (
                <Link href="/profile?sheet=kyc" onClick={onClose} className="flex items-center gap-3 rounded-2xl border border-border bg-olive-card/60 px-4 py-3.5">
                  <ShieldCheck size={16} className="text-volt" />
                  <div className="flex-1">
                    <div className="text-[13px] font-semibold text-text-primary">Identity verification (KYC)</div>
                    <div className="text-[11px] text-text-muted">Upload ID front & back + a selfie</div>
                  </div>
                  <ChevronRight size={14} className="text-text-dim" />
                </Link>
              )}
              {!s.settings.twofaEnabled && (
                <Link href="/profile?sheet=security" onClick={onClose} className="flex items-center gap-3 rounded-2xl border border-border bg-olive-card/60 px-4 py-3.5">
                  <ShieldCheck size={16} className="text-volt" />
                  <div className="flex-1">
                    <div className="text-[13px] font-semibold text-text-primary">Two-factor authentication</div>
                    <div className="text-[11px] text-text-muted">Protect payouts with an OTP layer</div>
                  </div>
                  <ChevronRight size={14} className="text-text-dim" />
                </Link>
              )}
            </div>
            <p className="mt-3 text-[11px] text-text-dim">Withdrawals also follow a 24-hour lock after password or 2FA changes.</p>
          </div>
        ) : (
          <>
            {/* method */}
            <p className="text-[11px] text-text-muted mb-2">Whitelisted destination</p>
            <div className="space-y-2 mb-4">
              {WITHDRAW_METHODS.map((mt) => (
                <button key={mt.id} onClick={() => setMethod(mt)} className={`w-full flex items-center gap-3 rounded-2xl border px-4 py-3 text-left ${method.id === mt.id ? "border-volt/50 bg-volt/10" : "border-border bg-olive-card/60"}`}>
                  <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center"><Landmark size={14} className="text-volt" /></div>
                  <div className="flex-1">
                    <div className="text-[12px] font-semibold text-text-primary">{mt.name}</div>
                    <div className="text-[10px] text-text-muted">Min ${mt.min} · {mt.feePct ? `${mt.feePct}% fee` : "No fee"}</div>
                  </div>
                </button>
              ))}
            </div>

            {/* amount */}
            <div className="flex items-center justify-between rounded-2xl bg-olive-card/60 border border-border px-4 py-3">
              <span className="text-[12px] text-text-muted">Amount</span>
              <span className="text-[22px] font-bold text-text-primary tabular-nums">$<input
                value={amount}
                onChange={(e) => setAmount(Math.max(0, Number(e.target.value.replace(/[^0-9.]/g, "")) || 0))}
                inputMode="decimal"
                className="w-20 bg-transparent text-right outline-none tabular-nums"
              /></span>
            </div>
            <div className="flex gap-2 mt-3">
              {[25, 50, 100].map((c) => (
                <button key={c} onClick={() => setAmount(c)} className={`flex-1 rounded-full py-2 text-[12px] font-semibold border ${amount === c ? "bg-volt text-text-dark border-volt" : "bg-olive-card text-text-muted border-border"}`}>${c}</button>
              ))}
              <button onClick={() => setAmount(Math.floor(s.available))} className="flex-1 rounded-full py-2 text-[12px] font-semibold border bg-olive-card text-text-muted border-border">Max</button>
            </div>
            {amount > s.available && <p className="mt-2 text-[11px] text-red-loss">Exceeds available balance — <Link href="/assets?flow=deposit" onClick={onClose} className="underline">deposit</Link></p>}

            <div className="mt-3 rounded-2xl bg-olive-bg/50 divide-y divide-border/40">
              <div className="flex justify-between px-4 py-2.5 text-[12px]"><span className="text-text-muted">Fee</span><span className="text-text-primary tabular-nums">${fmtWithSymbol(fee)}</span></div>
              <div className="flex justify-between px-4 py-2.5 text-[12px]"><span className="text-text-muted">You receive</span><span className="text-volt font-bold tabular-nums">${fmtWithSymbol(received)}</span></div>
            </div>

            {/* 2FA */}
            <p className="text-[11px] text-text-muted mt-4 mb-1">Confirm with your 2FA code</p>
            <OTPInput
              length={6}
              mask
              value={otp}
              onChange={(v) => { setOtp(v); setOtpStatus("idle"); }}
              onComplete={submit}
              status={otpStatus}
              errorMessage="Wrong code — try again"
              successMessage="Code accepted"
              hint="Open your authenticator app"
              aria-label="Two factor code"
            />

            <button onClick={submit} disabled={!valid || otpStatus === "success"} className="mt-4 w-full rounded-2xl bg-volt text-text-dark py-3.5 text-[14px] font-semibold disabled:opacity-40">
              Submit withdrawal
            </button>
            <p className="mt-2 text-[10px] text-text-dim text-center">Funds move to Pending withdrawal until the request completes. Rejected requests return funds with a reason.</p>
          </>
        )}
      </div>
    </BottomSheet>
  );
}

/* ------------------------------------------------------------------ */
/* Transaction detail sheet                                            */
/* ------------------------------------------------------------------ */

function TxDetailSheet({ tx, onClose }: { tx: Transaction | null; onClose: () => void }) {
  const { trades } = useStore();
  const trade = tx?.tradeId ? (trades.find((t) => t.id === tx.tradeId) ?? null) : null;
  return (
    <BottomSheet open={!!tx} onOpenChange={(v) => !v && onClose()} snapPoints={[0.7]} title="Transaction detail">
      {tx && (
        <div className="px-1">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-11 h-11 rounded-2xl bg-olive-card border border-border flex items-center justify-center">
              {tx.type === "deposit" ? <ArrowDownToLine size={17} className="text-volt" /> :
                tx.type === "withdrawal" ? <ArrowUpFromLine size={17} className="text-red-loss" /> :
                tx.type === "referral" ? <Gift size={17} className="text-volt" /> :
                <TrendingUp size={17} className="text-text-muted" />}
            </div>
            <div className="flex-1">
              <div className="text-[14px] font-semibold text-text-primary">{tx.title}</div>
              <div className="text-[11px] text-text-muted">{fmtDate(tx.createdAt)}</div>
            </div>
            <div className={`text-[16px] font-bold tabular-nums ${tx.amount >= 0 ? "text-volt" : "text-text-primary"}`}>
              {tx.amount >= 0 ? "+" : "−"}${fmtWithSymbol(Math.abs(tx.amount))}
            </div>
          </div>

          <div className="rounded-2xl bg-olive-card/60 border border-cream/5 divide-y divide-border/40">
            <DRow k="Reference ID" v={tx.reference} />
            {tx.method && <DRow k="Method" v={tx.method} />}
            {tx.fee != null && tx.fee > 0 && <DRow k="Fee" v={`${fmtWithSymbol(tx.fee)}`} />}
            <DRow k="Status" v={tx.status} />
            <DRow k="Date" v={fmtDate(tx.createdAt)} />
          </div>

          {/* status timeline */}
          <div className="mt-4 rounded-2xl bg-olive-bg/50 px-4 py-3">
            {["Created", "Processing", "Completed"].map((step, i) => {
              const reached = tx.status === "completed" ? 2 : tx.status === "pending" ? 1 : 0;
              const failed = tx.status === "failed" && i === 1;
              return (
                <div key={step} className="flex items-center gap-2 py-1">
                  <span className={`w-2 h-2 rounded-full ${failed ? "bg-red-loss" : i <= reached ? "bg-volt" : "bg-border"}`} />
                  <span className={`text-[11px] ${i <= reached ? "text-text-primary" : "text-text-dim"}`}>{step}{failed ? " → failed" : ""}</span>
                </div>
              );
            })}
          </div>

          {trade && (
            <Link href={`/stock?trade=${trade.id}`} onClick={onClose} className="mt-3 block w-full rounded-2xl bg-olive-card/60 border border-border text-text-primary py-3 text-center text-[13px] font-semibold">
              View trade result
            </Link>
          )}
        </div>
      )}
    </BottomSheet>
  );
}

function DRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-center justify-between px-4 py-2.5">
      <span className="text-[12px] text-text-muted">{k}</span>
      <span className="text-[12px] font-medium text-text-primary tabular-nums capitalize">{v}</span>
    </div>
  );
}
