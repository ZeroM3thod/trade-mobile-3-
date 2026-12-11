"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Eye, EyeOff, Gift, RefreshCcw, ShieldCheck, TrendingUp, Users, Wallet } from "lucide-react";
import { AppShell, PageSkeleton } from "@/components/AppShell";
import { TradeResultSheet } from "@/components/TradeResultSheet";
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/motion/collapsible";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import { NumberTicker } from "@/components/motion/number-ticker";
import {
  useStore, fmtMoney, fmtPrice, fmtCountdown, fmtDate, type Trade,
} from "@/lib/store";
import { convertFromUsd, fmtWithSymbol, getActiveCurrency } from "@/lib/currency";

/** Ticking "now" so countdowns re-render every second. */
function useNow() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(iv);
  }, []);
  return now;
}

export default function HomePage() {
  const s = useStore();
  const now = useNow();
  const [resultTrade, setResultTrade] = useState<Trade | null>(null);
  const [loading, setLoading] = useState(true);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 700);
    return () => window.clearTimeout(t);
  }, []);

  const openTrades = s.openTrades;
  const recent = s.settledTrades.slice(0, 5);
  const favourites = s.assets.filter((a) => a.favourite).slice(0, 5);
  const todayTrades = s.settledTrades.filter((t) => now - t.expiresAt < 12 * 60 * 60_000);
  const wins = todayTrades.filter((t) => t.status === "won").length;
  const netPL = todayTrades.reduce((sum, t) => sum + (t.profit ?? 0), 0);
  const best = todayTrades.reduce<Trade | null>((b, t) => ((t.profit ?? 0) > (b?.profit ?? 0) ? t : b), null);
  const total = s.available + s.inTrades;
  const money = (v: number) => (hidden ? "••••" : `${fmtWithSymbol(v)}`);

  /* Account action card — highest priority first */
  const action = !s.settings.kycVerified
    ? { icon: <ShieldCheck size={16} className="text-volt" />, text: "Verify your identity to unlock withdrawals", cta: "Get verified", href: "/profile?sheet=kyc" }
    : !s.settings.twofaEnabled
      ? { icon: <ShieldCheck size={16} className="text-volt" />, text: "Two-factor authentication is off — secure your account", cta: "Enable 2FA", href: "/profile?sheet=security" }
      : s.accountId === "real" && s.available === 0
        ? { icon: <Wallet size={16} className="text-volt" />, text: "Your Real balance is zero — fund it to start trading", cta: "Deposit", href: "/assets?flow=deposit" }
        : null;

  const mask = (v: string) => (hidden ? v.replace(/[0-9.,]/g, "•") : v);

  if (!s.ready) {
    return (
      <AppShell active={0}>
        <PageSkeleton rows={6} />
      </AppShell>
    );
  }

  return (
    <AppShell active={0}>
      {/* 1 — Balance card */}
      <div className="px-5">
        <div className="rounded-[22px] bg-olive-card border border-cream/8 p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[11px] text-text-muted font-medium uppercase tracking-wide">Total balance</div>
              <div className="mt-1 text-[34px] leading-none font-bold text-text-primary tabular-nums num-ltr">
                {hidden ? "••••••" : <NumberTicker value={convertFromUsd(total)} decimals={2} prefix={getActiveCurrency().symbol} locale="en-US" startOnView={false} duration={0.8} />}
              </div>
            </div>
            <button
              onClick={() => setHidden(!hidden)}
              aria-label={hidden ? "Show amounts" : "Hide amounts"}
              className="w-9 h-9 rounded-full bg-olive-bg/60 border border-border flex items-center justify-center text-text-muted"
            >
              {hidden ? <Eye size={16} /> : <EyeOff size={16} />}
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl bg-olive-bg/50 px-3 py-2">
              <div className="text-[10px] text-text-muted">Available</div>
              <div className="text-[15px] font-semibold text-text-primary tabular-nums">{money(s.available)}</div>
            </div>
            <div className="rounded-xl bg-olive-bg/50 px-3 py-2">
              <div className="text-[10px] text-text-muted">In trades</div>
              <Link href="/stock?tab=open" className="text-[15px] font-semibold text-volt tabular-nums">
                {money(s.inTrades)} ›
              </Link>
            </div>
          </div>

          {s.accountId === "demo" ? (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button
                onClick={s.resetDemoBalance}
                className="rounded-2xl bg-cream text-text-dark py-3 flex items-center justify-center gap-2 text-[14px] font-semibold"
              >
                <RefreshCcw size={15} /> Reset demo
              </button>
              <button
                onClick={() => s.setAccountId("real")}
                className="rounded-2xl bg-volt text-text-dark py-3 flex items-center justify-center gap-2 text-[14px] font-semibold shadow-[0_6px_18px_-6px_rgba(201,245,58,0.5)]"
              >
                Switch to Real
              </button>
            </div>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link
                href="/assets?flow=withdraw"
                className="rounded-2xl bg-cream text-text-dark py-3 flex items-center justify-center gap-2 text-[14px] font-semibold"
              >
                Withdraw
              </Link>
              <Link
                href="/assets?flow=deposit"
                className="rounded-2xl bg-volt text-text-dark py-3 flex items-center justify-center gap-2 text-[14px] font-semibold shadow-[0_6px_18px_-6px_rgba(201,245,58,0.5)]"
              >
                Deposit
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* 6 — Account action card (highest priority, hidden if none) */}
      {action && !loading && (
        <div className="px-5 mt-4">
          <Link href={action.href} className="flex items-center gap-3 rounded-[18px] bg-volt/10 border border-volt/25 px-4 py-3">
            {action.icon}
            <span className="flex-1 text-[12px] font-medium text-text-primary">{action.text}</span>
            <span className="text-[12px] font-bold text-volt">{action.cta} ›</span>
          </Link>
        </div>
      )}

      {/* 2 — Active trades card (only when open trades exist) */}
      {openTrades.length > 0 && (
        <div className="px-5 mt-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-[16px] font-bold text-text-primary">Active trades</h2>
            <Link href="/stock?tab=open" className="text-[12px] text-text-muted font-medium">View all ›</Link>
          </div>
          <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40">
            {openTrades.map((t) => {
              const asset = s.assets.find((a) => a.id === t.assetId)!;
              const up = t.direction === "up";
              const winning = up ? s.priceOf(t.assetId) > t.entryPrice : s.priceOf(t.assetId) < t.entryPrice;
              const msLeft = t.expiresAt - now;
              return (
                <Link key={t.id} href={`/stock?trade=${t.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-olive-card2">
                  <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center text-[10px] font-bold text-text-primary shrink-0">
                    {asset.symbol.split("/")[0].slice(0, 3)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[13px] font-semibold text-text-primary">{asset.symbol}</span>
                      <span className={`text-[11px] font-bold ${up ? "text-volt" : "text-red-loss"}`}>{up ? "▲" : "▼"}</span>
                      <span className="text-[11px] text-text-muted tabular-nums">{money(t.stake)}</span>
                    </div>
                    <div className="text-[10px] text-text-muted tabular-nums">
                      Entry {fmtPrice(t.entryPrice)} → Live {fmtPrice(s.priceOf(t.assetId))}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <AnimatedBadge status={winning ? "success" : "danger"} size="sm">
                      {winning ? "Winning" : "Losing"}
                    </AnimatedBadge>
                    <div className="mt-1 text-[10px] text-text-muted tabular-nums">
                      {fmtCountdown(msLeft)} · {hidden ? "••" : `+${fmtWithSymbol(t.stake * (t.payoutPct / 100))}`}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* 3 — Watchlist / Quick trade card */}
      <div className="px-5 mt-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[16px] font-bold text-text-primary">Quick trade</h2>
          <span className="text-[12px] text-text-muted font-medium">Payout</span>
        </div>
        {favourites.length === 0 ? (
          <div className="rounded-[18px] bg-olive-card border border-cream/8 px-4 py-6 text-center">
            <p className="text-[13px] text-text-muted">Star assets on Market to see them here</p>
            <Link href="/stock" className="mt-3 inline-flex rounded-full bg-volt text-text-dark text-[13px] font-semibold px-5 py-2">
              Go to Trade
            </Link>
          </div>
        ) : (
          <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40">
            {favourites.map((a) => (
              <Link key={a.id} href={`/stock?asset=${a.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-olive-card2">
                <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center text-[10px] font-bold text-text-primary shrink-0">
                  {a.symbol.split("/")[0].slice(0, 3)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-text-primary">{a.symbol}</div>
                  <div className="text-[10px] text-text-muted">{a.name}</div>
                </div>
                <div className="text-right shrink-0 mr-2">
                  <div className="text-[13px] font-semibold text-text-primary tabular-nums">{fmtPrice(s.priceOf(a.id))}</div>
                  <div className={`text-[10px] tabular-nums ${a.change24h >= 0 ? "text-volt" : "text-red-loss"}`}>
                    {a.change24h >= 0 ? "+" : ""}{a.change24h.toFixed(2)}%
                  </div>
                </div>
                <span className="rounded-full bg-volt/15 text-volt text-[11px] font-bold px-2.5 py-1 tabular-nums">{a.payout}%</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* 4 — Today's performance card */}
      <div className="px-5 mt-4">
        <Link href="/profile" className="block rounded-[18px] bg-olive-card border border-cream/8 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-[14px] font-bold text-text-primary">Today&apos;s performance</h3>
            <span className="text-[11px] text-text-muted">{s.accountId === "demo" ? "Demo" : "Real"} account ›</span>
          </div>
          {todayTrades.length === 0 ? (
            <div className="flex items-center justify-between">
              <p className="text-[12px] text-text-muted">No trades today</p>
              <span className="rounded-full bg-volt text-text-dark text-[12px] font-semibold px-4 py-1.5">Start trading</span>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2 text-center">
              <div>
                <div className="text-[17px] font-bold text-text-primary tabular-nums">{todayTrades.length}</div>
                <div className="text-[9px] text-text-muted">Trades</div>
              </div>
              <div>
                <div className="text-[17px] font-bold text-text-primary tabular-nums">{Math.round((wins / todayTrades.length) * 100)}%</div>
                <div className="text-[9px] text-text-muted">Win rate</div>
              </div>
              <div>
                <div className={`text-[17px] font-bold tabular-nums ${netPL >= 0 ? "text-volt" : "text-red-loss"}`}>
                  {netPL >= 0 ? "+" : "−"}{mask(fmtWithSymbol(Math.abs(netPL)))}
                </div>
                <div className="text-[9px] text-text-muted">Net P/L</div>
              </div>
              <div>
                <div className="text-[17px] font-bold text-volt tabular-nums">
                  {best ? `+${fmtWithSymbol(best.profit!)}` : "—"}
                </div>
                <div className="text-[9px] text-text-muted">Best trade</div>
              </div>
            </div>
          )}
        </Link>
      </div>

      {/* 5 — Recent results card */}
      <div className="px-5 mt-4">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[16px] font-bold text-text-primary">Recent results</h2>
          <Link href="/stock?tab=history" className="text-[12px] text-text-muted font-medium">See all ›</Link>
        </div>
        <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40">
          {recent.map((t) => {
            const asset = s.assets.find((a) => a.id === t.assetId)!;
            const up = t.direction === "up";
            const win = t.status === "won";
            return (
              <button key={t.id} onClick={() => setResultTrade(t)} className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-olive-card2">
                <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center text-[10px] font-bold text-text-primary shrink-0">
                  {asset.symbol.split("/")[0].slice(0, 3)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-text-primary">
                    {asset.symbol} <span className={up ? "text-volt" : "text-red-loss"}>{up ? "▲" : "▼"}</span>
                  </div>
                  <div className="text-[10px] text-text-muted">{Math.round((t.expiresAt - t.openedAt) / 60000)} min · {fmtDate(t.expiresAt)}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className={`text-[12px] font-bold tabular-nums ${win ? "text-volt" : t.status === "draw" ? "text-cream" : "text-red-loss"}`}>
                    {t.status === "won" ? `+${mask(fmtWithSymbol(t.profit!))}` : t.status === "draw" ? "Refund" : `−${mask(fmtWithSymbol(t.stake))}`}
                  </div>
                  <div className="text-[10px] text-text-muted capitalize">{t.status}</div>
                </div>
                <ChevronRight size={14} className="text-text-dim shrink-0" />
              </button>
            );
          })}
        </div>
      </div>

      {/* 7 — Referral card (collapsible) */}
      <div className="px-5 mt-4 mb-6">
        <Collapsible className="rounded-[18px] bg-olive-card border border-cream/8 overflow-hidden">
          <CollapsibleTrigger className="w-full flex items-center gap-3 px-4 py-4">
            <div className="w-9 h-9 rounded-full bg-volt/15 flex items-center justify-center">
              <Gift size={17} className="text-volt" />
            </div>
            <div className="flex-1 text-left">
              <div className="text-[14px] font-semibold text-text-primary">Invite friends, earn 10%</div>
              <div className="text-[11px] text-text-muted tabular-nums">
                {hidden ? "••" : `${fmtWithSymbol(s.referral.lifetimeEarned)}`} earned · {s.referral.users.length} friends joined
              </div>
            </div>
            <ChevronRight size={15} className="text-text-dim" />
          </CollapsibleTrigger>
          <CollapsibleContent className="px-4 pb-4 -mt-1">
            <div className="grid grid-cols-3 gap-2 text-center mb-3">
              <div className="rounded-xl bg-olive-bg/50 py-2">
                <div className="text-[15px] font-bold text-volt tabular-nums">{hidden ? "••" : `${fmtWithSymbol(s.referral.lifetimeEarned)}`}</div>
                <div className="text-[9px] text-text-muted">Earned</div>
              </div>
              <div className="rounded-xl bg-olive-bg/50 py-2">
                <div className="text-[15px] font-bold text-text-primary tabular-nums">{s.referral.users.length}</div>
                <div className="text-[9px] text-text-muted">Invited</div>
              </div>
              <div className="rounded-xl bg-olive-bg/50 py-2">
                <div className="text-[15px] font-bold text-text-primary tabular-nums">10%</div>
                <div className="text-[9px] text-text-muted">Commission</div>
              </div>
            </div>
            <Link
              href="/refer"
              className="flex items-center justify-center gap-2 rounded-xl bg-volt text-text-dark text-[13px] font-semibold py-2.5"
            >
              <Users size={15} /> Invite friends
            </Link>
          </CollapsibleContent>
        </Collapsible>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-text-dim">
          <TrendingUp size={11} /> Prices update live. Payout rates lock at trade open.
        </p>
      </div>

      <TradeResultSheet trade={resultTrade} open={!!resultTrade} onOpenChange={(v) => !v && setResultTrade(null)} />
    </AppShell>
  );
}
