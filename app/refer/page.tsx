"use client";

import { useState } from "react";
import { Info, Users } from "lucide-react";
import { AppShell, PageSkeleton } from "@/components/AppShell";
import { BottomSheet } from "@/components/motion/bottom-sheet";
import { AnimatedQrCode } from "@/components/motion/qr-code";
import { CopyButton } from "@/components/motion/copy-button";
import { ShareButton, type ShareAction } from "@/components/motion/share-button";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import { FunnelChart, FunnelChartPlot, FunnelChartSummary } from "@/components/charts/funnel-chart";
import { useStore, fmtMoney, fmtDate } from "@/lib/store";
import { fmtWithSymbol } from "@/lib/currency";

const COMMISSION_PCT = 10;

export default function ReferPage() {
  const s = useStore();
  const r = s.referral;
  const [qrOpen, setQrOpen] = useState(false);
  const hide = s.balanceHidden;
  const m = (v: number) => (hide ? "••••" : `${fmtWithSymbol(v)}`);

  const invited = r.users.length;
  const deposited = r.users.filter((u) => u.deposited).length;
  const active = r.users.filter((u) => u.active).length;
  const tiers = [1, 5, 10, 25];
  const nextTier = tiers.find((t) => t > active);
  const progress = nextTier ? Math.min(1, active / nextTier) : 1;

  const shareActions: ShareAction[] = [
    { id: "copy", label: "Copy link", icon: "link" },
    { id: "telegram", label: "Telegram", icon: "send" },
    { id: "whatsapp", label: "WhatsApp", icon: "message" },
    { id: "more", label: "More", icon: "share" },
  ];

  const onShare = (id: string) => {
    const text = `Trade fixed-time on TradeX and get a welcome boost. Use my link: ${r.link}`;
    switch (id) {
      case "copy":
        navigator.clipboard?.writeText(r.link);
        s.showToast("Referral link copied", "success");
        return;
      case "telegram":
        window.open(`https://t.me/share/url?url=${encodeURIComponent(r.link)}&text=${encodeURIComponent(text)}`, "_blank");
        return;
      case "whatsapp":
        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
        return;
      default:
        if (navigator.share) navigator.share({ title: "TradeX", text, url: r.link }).catch(() => {});
        else s.showToast("Native share not available — link copied instead", "info");
    }
  };

  if (!s.ready) {
    return (
      <AppShell active={3} headerSubtitle="Referral">
        <PageSkeleton rows={6} />
      </AppShell>
    );
  }

  return (
    <AppShell active={3} headerSubtitle="Referral">
      {/* 1 — Invite card */}
      <div className="px-5">
        <div className="rounded-[22px] bg-gradient-to-br from-olive-card to-olive-card2 border border-volt/20 p-5">
          <div className="flex items-center gap-2 mb-1">
            <Users size={15} className="text-volt" />
            <span className="text-[11px] font-semibold text-volt uppercase tracking-wide">Invite &amp; earn {COMMISSION_PCT}%</span>
          </div>
          <p className="text-[12px] text-text-muted mb-3">
            Share your link — you earn {COMMISSION_PCT}% of every friend&apos;s Real-account trading volume, for life.
          </p>

          <div className="flex items-center gap-2 rounded-2xl bg-olive-bg/60 border border-border px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-[9px] text-text-dim uppercase tracking-wide">Referral code</div>
              <div className="text-[14px] font-bold text-text-primary tracking-wide truncate">{r.code}</div>
            </div>
            <CopyButton value={r.code} showLabel aria-label="Copy referral code" className="shrink-0 rounded-xl bg-volt/15 px-3 py-2 text-[11px] font-bold text-volt hover:bg-volt/25" />
          </div>

          <div className="mt-2 flex items-center gap-2 rounded-2xl bg-olive-bg/60 border border-border px-3 py-2.5">
            <div className="min-w-0 flex-1">
              <div className="text-[9px] text-text-dim uppercase tracking-wide">Invite link</div>
              <div className="text-[11px] text-text-muted truncate">{r.link}</div>
            </div>
            <CopyButton value={r.link} showLabel aria-label="Copy invite link" className="shrink-0 rounded-xl bg-volt/15 px-3 py-2 text-[11px] font-bold text-volt hover:bg-volt/25" />
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <ShareButton
              actions={shareActions}
              onAction={onShare}
              className="bg-volt text-text-dark rounded-2xl px-5 py-3 text-[13px] font-bold shadow-[0_8px_20px_-8px_rgba(201,245,58,0.6)]"
            />
            <button
              onClick={() => setQrOpen(true)}
              className="flex-1 rounded-2xl bg-olive-bg/60 border border-border text-text-primary py-3 text-[13px] font-semibold"
            >
              Show QR code
            </button>
          </div>
        </div>
      </div>

      {/* 2 — Earnings summary */}
      <div className="px-5 mt-4">
        <div className="rounded-[18px] bg-olive-card border border-cream/8 p-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[17px] font-bold text-volt tabular-nums">{m(r.lifetimeEarned)}</div>
              <div className="text-[9px] text-text-muted">Total earned</div>
            </div>
            <div>
              <div className="text-[17px] font-bold text-text-primary tabular-nums">{m(r.monthEarned)}</div>
              <div className="text-[9px] text-muted">This month</div>
            </div>
            <div>
              <div className="text-[17px] font-bold text-cream tabular-nums">{m(r.pendingEarned)}</div>
              <div className="text-[9px] text-text-muted">Pending</div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between rounded-xl bg-olive-bg/50 px-3 py-2.5">
            <span className="text-[11px] text-text-muted">Credited to your Real wallet</span>
            <a href="/assets" className="text-[12px] font-bold text-volt">Open Wallet ›</a>
          </div>
        </div>
      </div>

      {/* 3 — Funnel stats */}
      <div className="px-5 mt-4">
        <h2 className="text-[16px] font-bold text-text-primary mb-2">Your funnel</h2>
        <div className="rounded-[18px] bg-olive-card border border-cream/8 p-4">
          <FunnelChart
            stages={[
              { id: "invited", label: "Invited", value: invited, color: "#C9F53A" },
              { id: "deposited", label: "Deposited", value: deposited, color: "#D7F745" },
              { id: "active", label: "Active traders", value: active, color: "#EDF1E6" },
            ]}
            unit="friends"
            formatValue={(v) => String(v)}
          >
            <FunnelChartPlot className="[&_svg]:w-full [&_text]:fill-text-primary [&_text]:text-[11px]" />
            <FunnelChartSummary className="[&_span]:text-text-muted [&_b]:text-text-primary" />
          </FunnelChart>
          <p className="mt-2 text-[10px] text-text-dim">
            Active = traded in the last 30 days on a Real account. Drop-off from Invited to Active: {invited ? Math.round(((invited - active) / invited) * 100) : 0}%.
          </p>
        </div>
      </div>

      {/* 4 — How it works */}
      <div className="px-5 mt-4">
        <h2 className="text-[16px] font-bold text-text-primary mb-2">How it works</h2>
        <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40">
          {[
            { n: 1, t: "Share your link", d: "Send it to friends via Telegram, WhatsApp or any app." },
            { n: 2, t: "Friend signs up & deposits", d: "They open a Real account and make a first deposit." },
            { n: 3, t: `You earn ${COMMISSION_PCT}% of their volume`, d: "Commission credits daily on every Real-account trade they place." },
          ].map((step) => (
            <div key={step.n} className="flex items-start gap-3 px-4 py-3">
              <span className="w-6 h-6 rounded-full bg-volt text-text-dark text-[11px] font-bold flex items-center justify-center shrink-0">{step.n}</span>
              <div>
                <div className="text-[13px] font-semibold text-text-primary">{step.t}</div>
                <div className="text-[11px] text-text-muted">{step.d}</div>
              </div>
            </div>
          ))}
        </div>

        {/* tier progress */}
        <div className="mt-3 rounded-[18px] bg-olive-card border border-cream/8 p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[13px] font-semibold text-text-primary">Tier {active >= 25 ? "Gold" : active >= 10 ? "Silver" : "Starter"}</span>
            <span className="text-[11px] text-text-muted tabular-nums">{active}/{nextTier ?? 25} active friends</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-olive-bg overflow-hidden">
            <div className="h-full rounded-full bg-volt transition-all" style={{ width: `${progress * 100}%` }} />
          </div>
          <p className="mt-2 text-[11px] text-text-dim flex items-center gap-1">
            <Info size={11} />
            {nextTier
              ? `${nextTier - active} more active friends → ${{ 5: "12%", 10: "15%", 25: "20%" }[nextTier] ?? "15%"} commission tier`
              : "Top tier reached — 20% commission on all referral volume."}
          </p>
        </div>
      </div>

      {/* 5 — Referred users list */}
      <div className="px-5 mt-4">
        <h2 className="text-[16px] font-bold text-text-primary mb-2">Referred users</h2>
        <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40">
          {r.users.map((u) => (
            <div key={u.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center text-[10px] font-bold text-text-muted shrink-0">
                {u.maskedName[0]}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-text-primary">{u.maskedName}</div>
                <div className="text-[10px] text-text-muted">Joined {fmtDate(u.joinedAt)}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[12px] font-bold text-text-primary tabular-nums">{m(u.commission)}</div>
                <AnimatedBadge
                  status={u.active ? "success" : u.deposited ? "info" : "neutral"}
                  size="sm"
                >
                  {u.active ? "Active" : u.deposited ? "Deposited" : "Registered"}
                </AnimatedBadge>
              </div>
            </div>
          ))}
          <p className="px-4 py-2.5 text-[10px] text-text-dim">
            Names stay masked for privacy. No friend balances or personal details are shown.
          </p>
        </div>
      </div>

      {/* 6 — Commission history */}
      <div className="px-5 mt-4 mb-6">
        <h2 className="text-[16px] font-bold text-text-primary mb-2">Commission history</h2>
        <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40">
          {r.commissions.map((c) => (
            <div key={c.id} className="flex items-center gap-3 px-4 py-3">
              <div className="w-8 h-8 rounded-full bg-volt/15 flex items-center justify-center shrink-0 text-[11px] font-bold text-volt">%</div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-text-primary">From {c.from}</div>
                <div className="text-[10px] text-text-muted">{fmtDate(c.creditedAt)}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-[13px] font-bold text-volt tabular-nums">{m(c.amount)}</div>
                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-semibold capitalize ${c.status === "credited" ? "bg-volt/15 text-volt" : "bg-cream/10 text-cream"}`}>
                  {c.status}
                </span>
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-[10px] text-text-dim px-1">
          Rules: commissions come only from Real-account activity. Self-referrals and multi-account abuse (same device, IP or payment method) are blocked and reviewed. Commissions credit on a fixed daily schedule. Every credited entry also appears in Wallet › Transactions.
        </p>
      </div>

      {/* QR sheet */}
      <BottomSheet open={qrOpen} onOpenChange={setQrOpen} snapPoints={[0.72]} title="Scan to join" description={r.code}>
        <div className="flex flex-col items-center">
          <div className="rounded-[20px] bg-cream p-4">
            <AnimatedQrCode value={r.link} shown size={210} ink="#232B18" paper="#EDF1E6" variant="swarm" />
          </div>
          <p className="mt-3 text-[11px] text-text-muted text-center max-w-[240px]">
            Friends scan this code to sign up with your referral — works offline, no typing needed.
          </p>
          <CopyButton value={r.link} showLabel className="mt-3 rounded-xl bg-volt/15 px-4 py-2 text-[12px] font-bold text-volt hover:bg-volt/25" />
        </div>
      </BottomSheet>
    </AppShell>
  );
}
