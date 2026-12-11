"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  BadgeCheck, BellRing, ChevronRight, CircleHelp, Gift,
  Landmark, Languages, LogOut, ScrollText, ShieldCheck, SlidersHorizontal, UserRound,
} from "lucide-react";
import { AppShell, PageSkeleton } from "@/components/AppShell";
import { BottomSheet } from "@/components/motion/bottom-sheet";
import { CopyButton } from "@/components/motion/copy-button";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import { useT } from "@/lib/app-messages";
import { useStore, type Duration } from "@/lib/store";
import { fmtWithSymbol } from "@/lib/currency";

export default function ProfilePage() {
  return (
    <Suspense fallback={null}>
      <ProfileInner />
    </Suspense>
  );
}

type SheetId = null | "payments" | "logout";

const USER_ID = "TX-88412-JD";

function ProfileInner() {
  const t = useT();
  const s = useStore();
  const params = useSearchParams();
  const [sheet, setSheet] = useState<SheetId>(null);
  const [period, setPeriod] = useState<"7d" | "30d" | "all">("30d");

  /* deep links: ?sheet=kyc | security → the new sub pages */
  const deepLinked = useMemo(() => {
    const sh = params.get("sheet");
    if (sh === "kyc") return "/profile/verify";
    if (sh === "security") return "/profile/security";
    return null;
  }, [params]);
  const router = useRouter();
  useEffect(() => {
    if (deepLinked) router.replace(deepLinked);
  }, [deepLinked, router]);

  /* trading statistics — active account only */
  const stats = useMemo(() => {
    const cutoff = period === "all" ? 0 : Date.now() - (period === "7d" ? 7 : 30) * 24 * 3600_000;
    const trades = s.settledTrades.filter((tr) => tr.expiresAt >= cutoff);
    const wins = trades.filter((tr) => tr.status === "won").length;
    const net = trades.reduce((sum, tr) => sum + (tr.profit ?? 0), 0);
    const volume = trades.reduce((sum, tr) => sum + tr.stake, 0);
    const avgStake = trades.length ? volume / trades.length : 0;
    const byAsset: Record<string, number> = {};
    trades.forEach((tr) => (byAsset[tr.assetId] = (byAsset[tr.assetId] ?? 0) + 1));
    const favourite = Object.entries(byAsset).sort((a, b) => b[1] - a[1])[0]?.[0];
    const durWin = (d: Duration) => {
      const list = trades.filter((tr) => Math.round((tr.expiresAt - tr.openedAt) / 60000) === d);
      const w = list.filter((tr) => tr.status === "won").length;
      return list.length ? { rate: Math.round((w / list.length) * 100), n: list.length } : { rate: 0, n: 0 };
    };
    return {
      count: trades.length,
      winRate: trades.length ? Math.round((wins / trades.length) * 100) : 0,
      net,
      volume,
      avgStake,
      favourite: s.assets.find((a) => a.id === favourite)?.symbol ?? "—",
      dur5: durWin(5), dur10: durWin(10), dur20: durWin(20),
    };
  }, [s.settledTrades, s.assets, period]);

  const hide = s.balanceHidden;
  const m = (v: number) => (hide ? "••••" : fmtWithSymbol(v));

  const kycBadge = s.settings.kycStatus === "verified"
    ? { status: "success" as const, label: t("common.verified") }
    : s.settings.kycStatus === "pending"
      ? { status: "warning" as const, label: t("common.pending") }
      : { status: "warning" as const, label: t("common.unverified") };

  const name = s.settings.profile.name;
  const initials = name.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("") || "TH";

  const LINKS: { href: string; label: string; hint: string; icon: React.ReactNode; warn?: boolean }[] = [
    { href: "/profile/personal", label: t("profile.personal"), hint: t("profile.personalHint"), icon: <UserRound size={16} className="text-volt" /> },
    {
      href: "/profile/verify",
      label: t("profile.identity"),
      hint: s.settings.kycStatus === "verified" ? t("profile.kycVerified") : s.settings.kycStatus === "pending" ? t("profile.kycPending") : t("profile.identityHint"),
      icon: <BadgeCheck size={16} className="text-volt" />,
    },
    {
      href: "/profile/security",
      label: t("profile.security"),
      hint: s.settings.twofaEnabled ? t("profile.twoFaOn") : t("profile.twoFaOff"),
      icon: <ShieldCheck size={16} className="text-volt" />,
      warn: !s.settings.twofaEnabled,
    },
    { href: "/profile/trading-settings", label: t("profile.trading"), hint: t("profile.tradingHint"), icon: <SlidersHorizontal size={16} className="text-volt" /> },
    { href: "/profile/notifications", label: t("profile.notifications"), hint: t("profile.notificationsHint"), icon: <BellRing size={16} className="text-volt" /> },
    { href: "/profile/app-settings", label: t("profile.app"), hint: t("profile.appHint"), icon: <Languages size={16} className="text-volt" /> },
    { href: "/profile/help", label: t("profile.help"), hint: t("profile.helpHint"), icon: <CircleHelp size={16} className="text-volt" /> },
    { href: "/profile/legal", label: t("profile.legal"), hint: t("profile.legalHint"), icon: <ScrollText size={16} className="text-volt" /> },
  ];

  if (deepLinked) {
    return (
      <AppShell active={4}>
        <PageSkeleton rows={2} />
      </AppShell>
    );
  }

  return (
    <AppShell active={4} headerSubtitle="Profile">
      {s.ready ? null : <PageSkeleton rows={8} />}
      {s.ready && (
      <>
      {/* 1 — Profile header */}
      <div className="px-5">
        <div className="rounded-[22px] bg-olive-card border border-cream/8 p-5">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#5a6b4a] to-[#2a3a20] ring-2 ring-volt flex items-center justify-center text-cream text-[16px] font-bold shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[17px] font-bold text-text-primary">{name}</span>
                <AnimatedBadge status={kycBadge.status} size="sm">{kycBadge.label}</AnimatedBadge>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="text-[11px] text-text-muted tabular-nums num-ltr">ID {USER_ID}</span>
                <CopyButton value={USER_ID} aria-label="Copy user ID" showLabel={false} className="text-text-dim hover:text-volt" />
              </div>
              <div className="text-[10px] text-text-dim">
                {t("profile.member")} March 2025 · {s.accountId === "demo" ? t("header.demo") : t("header.real")} · {s.settings.profile.country}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2 — Trading statistics card */}
      <div className="px-5 mt-4">
        <div className="rounded-[22px] bg-olive-card border border-cream/8 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-[15px] font-bold text-text-primary">{t("profile.trading")}</h2>
            <div className="flex rounded-full border border-border overflow-hidden">
              {(["7d", "30d", "all"] as const).map((p) => (
                <button key={p} onClick={() => setPeriod(p)}
                  className={`px-2.5 py-1 text-[10px] font-semibold ${period === p ? "bg-volt text-text-dark" : "text-text-dim"}`}>
                  {p === "all" ? "All" : p === "7d" ? "7D" : "30D"}
                </button>
              ))}
            </div>
          </div>

          {stats.count === 0 ? (
            <div className="py-4 text-center">
              <p className="text-[12px] text-text-muted">{t("stock.emptyHistory")}</p>
              <Link href="/stock" className="mt-2 inline-flex rounded-full bg-volt text-text-dark text-[12px] font-bold px-4 py-2">{t("nav.trade")}</Link>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-4 gap-2 text-center">
                <Stat v={String(stats.count)} l="Trades" />
                <Stat v={`${stats.winRate}%`} l="Win rate" />
                <Stat v={hide ? "••" : `${stats.net >= 0 ? "+" : "−"}${fmtWithSymbol(Math.abs(stats.net))}`} l="Net P/L" tone={stats.net >= 0 ? "text-volt" : "text-red-loss"} />
                <Stat v={hide ? "••" : fmtWithSymbol(stats.volume)} l="Volume" />
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                <Stat v={stats.favourite} l="Favourite" small />
                <Stat v={hide ? "••" : fmtWithSymbol(stats.avgStake, 0)} l="Avg stake" small />
                <Stat v={s.accountId === "demo" ? t("header.demo") : t("header.real")} l="Account" small />
              </div>
              {/* result split per duration */}
              <div className="mt-3 rounded-2xl bg-olive-bg/50 p-3">
                <div className="text-[10px] text-text-muted mb-2">Win rate by duration</div>
                {([stats.dur5, stats.dur10, stats.dur20] as const).map((d, i) => (
                  <div key={i} className="flex items-center gap-2 py-1">
                    <span className="text-[10px] text-text-muted w-10 num-ltr">{[5, 10, 20][i]} min</span>
                    <div className="flex-1 h-1.5 rounded-full bg-olive-card overflow-hidden">
                      <div className="h-full rounded-full bg-volt" style={{ width: `${d.rate}%` }} />
                    </div>
                    <span className="text-[10px] text-text-primary tabular-nums w-16 text-right num-ltr">{d.rate}% · {d.n}</span>
                  </div>
                ))}
              </div>
              <Link href="/stock?tab=history" className="mt-3 block text-center rounded-2xl bg-olive-card2 border border-border text-text-primary text-[13px] font-semibold py-2.5">
                {t("stock.history")} ›
              </Link>
            </>
          )}
        </div>
      </div>

      {/* 3 — Menu list → sub pages */}
      <div className="px-5 mt-4 mb-6">
        <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40 overflow-hidden">
          {LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="flex items-center gap-3 px-4 py-3.5 active:bg-olive-card2">
              <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center shrink-0">{item.icon}</div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-text-primary flex items-center gap-2">
                  {item.label}
                  {item.warn && <span className="w-2 h-2 rounded-full bg-red-loss animate-pulse" />}
                </div>
                {item.hint && <div className="text-[10px] text-text-muted truncate">{item.hint}</div>}
              </div>
              <ChevronRight size={14} className="text-text-dim shrink-0 rtl:rotate-180" />
            </Link>
          ))}
          {/* Referral program stays on its own tab page */}
          <Link href="/refer" className="flex items-center gap-3 px-4 py-3.5 active:bg-olive-card2">
            <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center shrink-0">
              <Gift size={16} className="text-volt" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-text-primary">{t("nav.refer")}</div>
              <div className="text-[10px] text-text-muted truncate">
                {s.referral.users.length} friends · {m(s.referral.lifetimeEarned)}
              </div>
            </div>
            <ChevronRight size={14} className="text-text-dim shrink-0 rtl:rotate-180" />
          </Link>
          {/* Payments stays a sheet */}
          <button onClick={() => setSheet("payments")} className="w-full flex items-center gap-3 px-4 py-3.5 text-left active:bg-olive-card2">
            <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center shrink-0">
              <Landmark size={16} className="text-volt" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-text-primary">{t("profile.payments")}</div>
              <div className="text-[10px] text-text-muted truncate">{t("profile.paymentsHint")}</div>
            </div>
            <ChevronRight size={14} className="text-text-dim shrink-0 rtl:rotate-180" />
          </button>
        </div>

        <button onClick={() => setSheet("logout")} className="mt-4 w-full rounded-2xl bg-olive-card border border-red-loss/30 text-red-loss py-3.5 flex items-center justify-center gap-2 text-[14px] font-semibold">
          <LogOut size={15} /> {t("profile.logout")}
        </button>
        <p className="mt-3 text-center text-[10px] text-text-dim num-ltr">TradeX v1.1 · Fixed-time trading · 18+ only</p>
      </div>
      </>
      )}

      {/* Payments sheet (kept — destinations are wallet-level, not a sub page) */}
      <BottomSheet open={sheet === "payments"} onOpenChange={(v) => !v && setSheet(null)} snapPoints={[0.72]} title={t("profile.payments")}>
        <div className="px-1 space-y-2">
          {["bKash · 01***442", "Nagad · 01***773", "City Bank ****8841"].map((p) => (
            <div key={p} className="flex items-center gap-3 rounded-2xl border border-border bg-olive-card/60 px-4 py-3.5">
              <Landmark size={16} className="text-volt shrink-0" />
              <span className="flex-1 text-[13px] font-semibold text-text-primary num-ltr">{p}</span>
              <button
                onClick={() => s.showToast(p.startsWith("bKash") ? "Default destination" : "Set as default in the real flow (demo)", "info")}
                className="text-[11px] font-bold text-volt"
              >
                Default
              </button>
            </div>
          ))}
        </div>
      </BottomSheet>

      {/* Logout sheet */}
      <BottomSheet open={sheet === "logout"} onOpenChange={(v) => !v && setSheet(null)} snapPoints={[0.55]} title={t("profile.logout")}>
        <div className="px-1 text-center py-2">
          <LogOut size={30} className="text-red-loss mx-auto" />
          <p className="mt-3 text-[15px] font-bold text-text-primary">{t("profile.logoutConfirm")}</p>
          <p className="mt-1 text-[12px] text-text-muted">{t("profile.logoutConfirmMsg")}</p>
          <button onClick={() => { setSheet(null); s.showToast("Logged out (demo) — see you soon!", "info"); }}
            className="mt-4 w-full rounded-2xl bg-red-loss text-white py-3.5 text-[14px] font-bold">
            {t("profile.logout")}
          </button>
          <button onClick={() => setSheet(null)} className="mt-2 w-full rounded-2xl bg-olive-card/60 border border-border text-text-muted py-3 text-[13px] font-medium">
            {t("common.cancel")}
          </button>
        </div>
      </BottomSheet>
    </AppShell>
  );
}

function Stat({ v, l, tone, small }: { v: string; l: string; tone?: string; small?: boolean }) {
  return (
    <div>
      <div className={`${small ? "text-[13px]" : "text-[16px]"} font-bold tabular-nums num-ltr ${tone ?? "text-text-primary"}`}>{v}</div>
      <div className="text-[9px] text-text-muted">{l}</div>
    </div>
  );
}
