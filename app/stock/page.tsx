"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, Search, Star } from "lucide-react";
import { AppShell, PageSkeleton } from "@/components/AppShell";
import { TradeResultSheet } from "@/components/TradeResultSheet";
import {
  CandlestickChart,
  CandlestickChartLegend,
  CandlestickChartPlot,
  type Candle,
} from "@/components/charts/candlestick-chart";
import { PredictionMarket, type PredictionMarketOrderValue, type PredictionMarketQuote } from "@/components/motion/prediction-market";
import { BottomSheet } from "@/components/motion/bottom-sheet";
import { AnimatedBadge } from "@/components/motion/animated-badge";
import { useT } from "@/lib/app-messages";
import { useStore, fmtPrice, fmtCountdown, fmtTime, fmtDate, type Direction, type Duration, type Trade } from "@/lib/store";
import { fmtWithSymbol } from "@/lib/currency";

export default function TradePage() {
  return (
    <Suspense fallback={null}>
      <TradeInner />
    </Suspense>
  );
}

const DURATIONS: Duration[] = [5, 10, 20];
const CANDLE_COUNT = 40;

/* ------------------------------------------------------------------ */
/* Candle builder — deterministic shape per asset+timeframe, shifted   */
/* so the last close tracks the live tick price.                       */
/* ------------------------------------------------------------------ */

function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}

function buildCandles(assetId: string, timeframe: "1m" | "5m" | "15m", livePrice: number, volatility: number, change24h: number): Candle[] {
  const rnd = mulberry32(hash(assetId + timeframe));
  const startPrice = livePrice / (1 + change24h / 100);
  const points: number[] = [];
  let p = startPrice;
  for (let i = 0; i < CANDLE_COUNT * 4; i++) {
    p = p * (1 + ((rnd() - 0.485) * volatility) / 8000);
    points.push(p);
  }
  /* shift so the series ends exactly at the live price */
  const drift = livePrice - points[points.length - 1];
  const tfMs = timeframe === "1m" ? 60_000 : timeframe === "5m" ? 300_000 : 900_000;
  const now = Date.now();
  const candles: Candle[] = [];
  for (let c = 0; c < CANDLE_COUNT; c++) {
    const slice = points.slice(c * 4, c * 4 + 4).map((v) => v + drift);
    const open = slice[0];
    const close = slice[3];
    const spread = Math.max(...slice) - Math.min(...slice);
    candles.push({
      id: `c${c}`,
      label: new Date(now - (CANDLE_COUNT - 1 - c) * tfMs).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false }),
      open,
      close,
      high: Math.max(...slice) + spread * 0.18,
      low: Math.min(...slice) - spread * 0.18,
      volume: 400 + Math.floor(rnd() * 2600) * (volatility / 20),
    });
  }
  return candles;
}

/* ------------------------------------------------------------------ */

function TradeInner() {
  const t = useT();
  const s = useStore();
  const params = useSearchParams();
  const [assetId, setAssetId] = useState("BTCUSD");
  const [timeframe, setTimeframe] = useState<"1m" | "5m" | "15m">("5m");
  const [duration, setDuration] = useState<Duration>(s.settings.defaultDuration);
  const [tab, setTab] = useState<"open" | "history">("open");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [resultTrade, setResultTrade] = useState<Trade | null>(null);
  const [now, setNow] = useState(Date.now());

  /* tick every second for countdowns */
  useEffect(() => {
    const iv = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(iv);
  }, []);

  /* deep links: ?asset / ?tab / ?trade */
  useEffect(() => {
    const asset = params.get("asset");
    const tradeId = params.get("trade");
    const tb = params.get("tab");
    if (asset) setAssetId(asset);
    if (tradeId) {
      const tr = s.trades.find((x) => x.id === tradeId);
      if (tr) {
        setAssetId(tr.assetId);
        if (tr.status === "open") setTab("open");
        else setResultTrade(tr);
      }
      window.history.replaceState(null, "", "/stock");
    } else if (tb === "open" || tb === "history") {
      setTab(tb);
      window.history.replaceState(null, "", "/stock");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params]);

  const asset = s.assets.find((a) => a.id === assetId)!;
  const hide = s.balanceHidden;
  const m = (v: number) => (hide ? "••••" : fmtWithSymbol(v));

  const history = s.settledTrades;
  const historyStats = useMemo(() => {
    const wins = history.filter((tr) => tr.status === "won").length;
    const net = history.reduce((sum, tr) => sum + (tr.profit ?? 0), 0);
    return { wins, net, count: history.length, winRate: history.length ? Math.round((wins / history.length) * 100) : 0 };
  }, [history]);
  const [resultFilter, setResultFilter] = useState<"all" | "won" | "lost" | "draw">("all");
  const filteredHistory = history.filter((tr) => resultFilter === "all" || tr.status === resultFilter);

  /* candlestick data — rebuilt when the tick price moves */
  const livePrice = s.priceOf(assetId);
  const candles = useMemo(
    () => buildCandles(assetId, timeframe, livePrice, asset.volatility, asset.change24h),
    [assetId, timeframe, livePrice, asset.volatility, asset.change24h],
  );

  /* trade ticket: outcome prices derived from the payout rate */
  const upPrice = +(100 / (100 + asset.payout)).toFixed(2);
  const downPrice = +(1 - upPrice).toFixed(2);

  const placeFromTicket = (order: PredictionMarketOrderValue, quote: PredictionMarketQuote) => {
    if (order.mode !== "buy") {
      s.showToast("Sell fills are simulated in this demo", "info");
      return;
    }
    if (!s.connected) {
      s.showToast("Prices delayed — reconnecting", "error");
      return;
    }
    if (!asset.marketOpen) {
      s.showToast("Market closed", "error");
      return;
    }
    const res = s.placeTrade({
      assetId,
      direction: (order.outcomeId === "down" ? "down" : "up") as Direction,
      stake: quote.amount,
      duration,
    });
    if (!res.ok) {
      s.showToast(res.reason ?? "Order rejected", "error");
      return;
    }
    s.showToast(`Trade placed · ${asset.symbol} ${order.outcomeId === "down" ? "Down ▼" : "Up ▲"} ${fmtWithSymbol(quote.amount)}`, "success");
  };

  const pickerAssets = s.assets.filter(
    (a) => a.symbol.toLowerCase().includes(pickerQuery.toLowerCase()) || a.name.toLowerCase().includes(pickerQuery.toLowerCase()),
  );

  if (!s.ready) {
    return (
      <AppShell active={2} headerSubtitle="Trade">
        <PageSkeleton rows={6} />
      </AppShell>
    );
  }

  return (
    <AppShell active={2} headerSubtitle="Trade">
      {/* 1 — Asset header (tap → picker) */}
      <button onClick={() => setPickerOpen(true)} className="w-full px-5">
        <div className="flex items-center gap-3 rounded-[18px] bg-olive-card border border-cream/8 px-4 py-3">
          <div className="w-9 h-9 rounded-full bg-volt/15 flex items-center justify-center text-[11px] font-bold text-volt shrink-0">
            {asset.symbol.split("/")[0].slice(0, 3)}
          </div>
          <div className="text-left min-w-0 flex-1">
            <div className="text-[14px] font-bold text-text-primary leading-tight">{asset.symbol}</div>
            <div className="text-[10px] text-text-muted truncate">{asset.name}</div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-[15px] font-bold text-text-primary tabular-nums num-ltr">{fmtPrice(livePrice)}</div>
            <div className={`text-[10px] font-medium tabular-nums num-ltr ${asset.change24h >= 0 ? "text-volt" : "text-red-loss"}`}>
              {asset.change24h >= 0 ? "+" : ""}{asset.change24h.toFixed(2)}% 24h
            </div>
          </div>
          <div className="text-center shrink-0 rounded-full bg-volt/15 text-volt text-[12px] font-bold px-2.5 py-1.5 tabular-nums num-ltr">
            {asset.payout}%
          </div>
          <ChevronDown size={15} className="text-text-dim shrink-0 rtl:rotate-180" />
        </div>
      </button>

      {/* timeframe chips — candlestick chart only (line chart removed) */}
      <div className="px-5 mt-3 flex items-center justify-between">
        <div className="flex gap-1.5">
          {(["1m", "5m", "15m"] as const).map((tf) => (
            <button key={tf} onClick={() => setTimeframe(tf)}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold border num-ltr ${timeframe === tf ? "bg-volt text-text-dark border-volt" : "bg-olive-card text-text-muted border-border"}`}>
              {tf}
            </button>
          ))}
        </div>
        <span className="text-[10px] text-text-dim">{t("stock.chartLabel")}</span>
      </div>

      {/* 2 — Live candlestick chart (beUI, app palette via .candle-volt) */}
      <div className="px-5 mt-2 candle-volt">
        <div className="rounded-[18px] bg-olive-card border border-cream/8 px-3 pt-3 pb-2">
          <CandlestickChart
            candles={candles}
            lastPrice={livePrice}
            formatPrice={(v) => fmtPrice(v)}
            label={t("stock.chartLabel")}
          >
            <div className="flex items-center justify-between px-1">
              <CandlestickChartLegend className="!text-[10px]" />
              <span className="text-[10px] font-semibold text-text-muted tabular-nums num-ltr">{timeframe}</span>
            </div>
            <CandlestickChartPlot height={240} className="mt-1.5" />
          </CandlestickChart>
        </div>
      </div>

      {/* 3 — Duration */}
      <div className="px-5 mt-4">
        <p className="text-[11px] text-text-muted mb-2">{t("stock.duration")}</p>
        <div className="flex gap-2">
          {DURATIONS.map((d) => (
            <button key={d} onClick={() => setDuration(d)}
              className={`flex-1 rounded-2xl py-2.5 text-[13px] font-bold border num-ltr ${duration === d ? "bg-volt text-text-dark border-volt" : "bg-olive-card text-text-muted border-border"}`}>
              {d} {t("common.minutes")}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[10px] text-text-dim tabular-nums num-ltr">
          {t("stock.expires")} {fmtTime(now + duration * 60000)}
        </p>
      </div>

      {/* 4 — Trade ticket (beUI PredictionMarket, same to same) */}
      <div className="px-5 mt-4">
        <div className="flex items-center justify-between mb-2 px-1">
          <p className="text-[11px] text-text-muted">{t("stock.payout")} {asset.payout}%</p>
          <p className="text-[11px] text-text-muted num-ltr">{t("stock.stake")} · {m(s.available)}</p>
        </div>
        <PredictionMarket
          outcomes={[
            { id: "up", label: "Up", price: upPrice },
            { id: "down", label: "Down", price: downPrice },
          ]}
          payoutPct={asset.payout}
          balance={s.available}
          minTrade={1}
          quickAmounts={[5, 10, 25, 50]}
          defaultValue={{ mode: "buy", outcomeId: "up", amount: String(s.settings.defaultAmount) }}
          onTrade={placeFromTicket}
          className="mx-auto border-border/70 bg-olive-card/60"
        />
        <p className="mt-2 text-[10px] text-text-dim text-center">
          Entry price locks at server tick. Win = stake + {asset.payout}% · Draw refunds stake.
        </p>
      </div>

      {/* 5+6 — Open / History tabs */}
      <div className="px-5 mt-5 mb-6">
        <div className="flex gap-2 mb-3">
          {(["open", "history"] as const).map((tb) => (
            <button key={tb} onClick={() => setTab(tb)}
              className={`flex-1 rounded-full py-2 text-[12px] font-bold border ${tab === tb ? "bg-olive-card2 text-text-primary border-cream/20" : "bg-olive-card/60 text-text-dim border-transparent"}`}>
              {tb === "open" ? `${t("stock.open")} (${s.openTrades.length})` : t("stock.history")}
            </button>
          ))}
        </div>

        {tab === "open" && (
          s.openTrades.length === 0 ? (
            <div className="rounded-[18px] bg-olive-card border border-cream/8 px-4 py-8 text-center">
              <p className="text-[13px] text-text-muted">{t("stock.empty")}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {s.openTrades.map((tr) => {
                const a = s.assets.find((x) => x.id === tr.assetId)!;
                const up = tr.direction === "up";
                const live = s.priceOf(tr.assetId);
                const winning = up ? live > tr.entryPrice : live < tr.entryPrice;
                const progress = Math.min(1, Math.max(0, (now - tr.openedAt) / (tr.expiresAt - tr.openedAt)));
                return (
                  <div key={tr.id} className="w-full rounded-[18px] bg-olive-card border border-cream/8 px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className={`text-[11px] font-bold ${up ? "text-volt" : "text-red-loss"}`}>{up ? "▲" : "▼"}</span>
                      <span className="text-[13px] font-semibold text-text-primary">{a.symbol}</span>
                      <span className="text-[12px] text-text-muted tabular-nums num-ltr">{m(tr.stake)}</span>
                      <AnimatedBadge status={winning ? "success" : "danger"} size="sm" className="ml-auto">{winning ? "Winning" : "Losing"}</AnimatedBadge>
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-text-muted tabular-nums num-ltr">
                      <span>{t("stock.entryPrice")} {fmtPrice(tr.entryPrice)}</span>
                      <span>Live {fmtPrice(live)}</span>
                      <span>{fmtCountdown(tr.expiresAt - now)} left</span>
                    </div>
                    <div className="mt-1.5 h-1 rounded-full bg-olive-bg overflow-hidden">
                      <div className="h-full bg-volt" style={{ width: `${progress * 100}%` }} />
                    </div>
                    <div className="mt-1.5 text-[10px] text-text-dim tabular-nums num-ltr">
                      Payout {hide ? "••" : fmtWithSymbol(tr.stake * (1 + tr.payoutPct / 100))} · {t("stock.expires")} {fmtTime(tr.expiresAt)}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        )}

        {tab === "history" && (
          <>
            {/* summary bar */}
            <div className="rounded-2xl bg-olive-card border border-cream/8 grid grid-cols-3 gap-1 p-3 text-center mb-3">
              <div>
                <div className="text-[16px] font-bold text-text-primary tabular-nums num-ltr">{historyStats.count}</div>
                <div className="text-[9px] text-text-muted">Trades</div>
              </div>
              <div>
                <div className="text-[16px] font-bold text-text-primary tabular-nums num-ltr">{historyStats.winRate}%</div>
                <div className="text-[9px] text-text-muted">Win rate</div>
              </div>
              <div>
                <div className={`text-[16px] font-bold tabular-nums num-ltr ${historyStats.net >= 0 ? "text-volt" : "text-red-loss"}`}>
                  {hide ? "••" : `${historyStats.net >= 0 ? "+" : "−"}${fmtWithSymbol(Math.abs(historyStats.net))}`}
                </div>
                <div className="text-[9px] text-text-muted">Net P/L</div>
              </div>
            </div>

            {/* filters */}
            <div className="flex gap-2 mb-3">
              {(["all", "won", "lost", "draw"] as const).map((r) => (
                <button key={r} onClick={() => setResultFilter(r)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold border capitalize ${resultFilter === r ? "bg-volt text-text-dark border-volt" : "bg-olive-card text-text-muted border-border"}`}>
                  {r === "all" ? "All" : r === "won" ? t("stock.won") : r === "lost" ? t("stock.lost") : t("stock.draw")}
                </button>
              ))}
            </div>

            {filteredHistory.length === 0 ? (
              <div className="rounded-[18px] bg-olive-card border border-cream/8 px-4 py-8 text-center">
                <p className="text-[13px] text-text-muted">{t("stock.emptyHistory")}</p>
              </div>
            ) : (
              <div className="rounded-[18px] bg-olive-card border border-cream/8 divide-y divide-border/40">
                {filteredHistory.slice(0, 20).map((tr) => {
                  const a = s.assets.find((x) => x.id === tr.assetId)!;
                  const up = tr.direction === "up";
                  return (
                    <button key={tr.id} onClick={() => setResultTrade(tr)} className="w-full flex items-center gap-3 px-4 py-3 text-left active:bg-olive-card2">
                      <span className={`text-[12px] font-bold ${up ? "text-volt" : "text-red-loss"}`}>{up ? "▲" : "▼"}</span>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium text-text-primary num-ltr">{a.symbol} · {m(tr.stake)}</div>
                        <div className="text-[10px] text-text-muted num-ltr">{Math.round((tr.expiresAt - tr.openedAt) / 60000)} min · {fmtDate(tr.expiresAt)}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className={`text-[12px] font-bold tabular-nums num-ltr ${tr.status === "won" ? "text-volt" : tr.status === "draw" ? "text-cream" : "text-red-loss"}`}>
                          {tr.status === "won" ? `+${hide ? "••" : fmtWithSymbol(tr.profit!)}` : tr.status === "draw" ? "Refund" : `−${hide ? "••" : fmtWithSymbol(tr.stake)}`}
                        </div>
                        <div className="text-[10px] text-text-muted">{tr.status === "won" ? t("stock.won") : tr.status === "lost" ? t("stock.lost") : tr.status === "draw" ? t("stock.draw") : t("stock.cancelled")}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      {/* Asset picker sheet */}
      <BottomSheet open={pickerOpen} onOpenChange={setPickerOpen} snapPoints={[0.8]} title={t("stock.pickAsset")}>
        <div className="px-1">
          <div className="flex items-center gap-2 rounded-2xl bg-olive-card/60 border border-border px-3 py-2.5 mb-3">
            <Search size={15} className="text-text-dim" />
            <input
              value={pickerQuery}
              onChange={(e) => setPickerQuery(e.target.value)}
              placeholder={t("stock.searchPh")}
              className="flex-1 bg-transparent text-[13px] text-text-primary outline-none placeholder:text-text-dim"
            />
          </div>
          <div className="space-y-1.5 max-h-[46vh] overflow-y-auto no-scrollbar">
            {pickerAssets.map((a) => (
              <button key={a.id} onClick={() => { setAssetId(a.id); setPickerOpen(false); }}
                className={`w-full flex items-center gap-3 rounded-2xl border px-4 py-3 text-left ${a.id === assetId ? "border-volt/50 bg-volt/10" : "border-border bg-olive-card/60"}`}>
                <div className="w-8 h-8 rounded-full bg-olive-bg/60 flex items-center justify-center text-[10px] font-bold text-text-primary shrink-0">
                  {a.symbol.split("/")[0].slice(0, 3)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-text-primary flex items-center gap-1.5 num-ltr">
                    {a.symbol} {a.favourite && <Star size={11} className="text-volt fill-volt" />}
                  </div>
                  <div className="text-[10px] text-text-muted truncate">{a.name}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[12px] font-semibold text-text-primary tabular-nums num-ltr">{fmtPrice(s.priceOf(a.id))}</div>
                  <div className={`text-[10px] tabular-nums num-ltr ${a.change24h >= 0 ? "text-volt" : "text-red-loss"}`}>{a.change24h >= 0 ? "+" : ""}{a.change24h.toFixed(2)}%</div>
                </div>
                <span className="rounded-full bg-volt/15 text-volt text-[10px] font-bold px-2 py-1 tabular-nums shrink-0 num-ltr">{a.payout}%</span>
              </button>
            ))}
          </div>
        </div>
      </BottomSheet>

      <TradeResultSheet trade={resultTrade} open={!!resultTrade} onOpenChange={(v) => !v && setResultTrade(null)} />
    </AppShell>
  );
}
