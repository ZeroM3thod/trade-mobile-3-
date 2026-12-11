"use client";

import { BottomSheet } from "@/components/motion/bottom-sheet";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import { useStore, fmtMoney, fmtPrice, fmtTime, type Trade } from "@/lib/store";

/** Trade Result detail — shown as a bottom sheet from Home / Trade history. */
export function TradeResultSheet({
  trade,
  open,
  onOpenChange,
}: {
  trade: Trade | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const { assets } = useStore();
  if (!trade) return null;
  const asset = assets.find((a) => a.id === trade.assetId);
  const dur = Math.round((trade.expiresAt - trade.openedAt) / 60000);
  const statusMeta: Record<string, { label: string; status: "success" | "danger" | "warning"; tone: string }> = {
    won: { label: "Won", status: "success", tone: "text-volt" },
    lost: { label: "Lost", status: "danger", tone: "text-red-loss" },
    draw: { label: "Draw", status: "warning", tone: "text-cream" },
    cancelled: { label: "Cancelled", status: "warning", tone: "text-cream" },
  };
  const meta = statusMeta[trade.status] ?? statusMeta.draw;

  const rows: [string, string][] = [
    ["Asset", `${asset?.symbol} · ${asset?.name}`],
    ["Direction", trade.direction === "up" ? "▲ Up (Buy)" : "▼ Down (Sell)"],
    ["Duration", `${dur} min`],
    ["Payout rate", `${trade.payoutPct}%`],
    ["Entry price", fmtPrice(trade.entryPrice)],
    ["Exit price", trade.exitPrice != null ? fmtPrice(trade.exitPrice) : "—"],
    ["Opened", fmtTime(trade.openedAt)],
    ["Expired", fmtTime(trade.expiresAt)],
  ];

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} snapPoints={[0.72]} title="Trade result">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-olive-card border border-border flex items-center justify-center text-[13px] font-bold text-text-primary">
            {asset?.symbol.split("/")[0].slice(0, 3)}
          </div>
          <div>
            <div className="text-[14px] font-semibold text-text-primary">{asset?.symbol}</div>
            <div className="text-[11px] text-text-muted">Stake ${fmtMoney(trade.stake)}</div>
          </div>
        </div>
        <AnimatedBadge status={meta.status} size="md">
          {meta.label}
        </AnimatedBadge>
      </div>

      <div className={`rounded-2xl px-4 py-3 mb-4 ${trade.profit != null && trade.profit > 0 ? "bg-volt/10" : trade.status === "lost" ? "bg-red-loss/10" : "bg-olive-card"}`}>
        <div className="flex items-baseline justify-between">
          <span className="text-[12px] text-text-muted">Profit / Loss</span>
          <span className={`text-[20px] font-bold tabular-nums ${meta.tone}`}>
            {trade.profit != null && trade.profit > 0 ? "+" : trade.profit != null && trade.profit < 0 ? "−" : ""}
            ${fmtMoney(Math.abs(trade.profit ?? 0))}
          </span>
        </div>
        <div className="mt-1 text-[10px] text-text-dim">
          {trade.status === "won" && `Stake $${fmtMoney(trade.stake)} + ${trade.payoutPct}% payout returned`}
          {trade.status === "lost" && "The stake is lost. Check the entry vs exit before your next trade."}
          {trade.status === "draw" && "Close price equalled entry price — stake refunded in full."}
          {trade.status === "cancelled" && "Feed outage — the order was cancelled and the stake refunded."}
        </div>
      </div>

      <div className="rounded-2xl bg-olive-card/60 border border-cream/5 divide-y divide-border/40">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between px-4 py-2.5">
            <span className="text-[12px] text-text-muted">{k}</span>
            <span className="text-[12px] font-medium text-text-primary tabular-nums">{v}</span>
          </div>
        ))}
      </div>

      {/* status timeline */}
      <div className="mt-4 flex items-center gap-2 px-1">
        {["Opened", "Expired", "Settled"].map((step, i) => (
          <div key={step} className="flex items-center gap-2 flex-1">
            <span className="w-2 h-2 rounded-full bg-volt shrink-0" />
            <span className="text-[10px] text-text-muted whitespace-nowrap">{step}</span>
            {i < 2 && <span className="flex-1 h-px bg-border" />}
          </div>
        ))}
      </div>
    </BottomSheet>
  );
}
