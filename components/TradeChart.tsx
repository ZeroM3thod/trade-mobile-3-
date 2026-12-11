"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import type { Asset, Trade } from "@/lib/store";
import { fmtPrice } from "@/lib/store";

export type Timeframe = "1m" | "5m" | "15m";

const TF_MS: Record<Timeframe, number> = { "1m": 60_000, "5m": 300_000, "15m": 900_000 };
const POINTS = 160;

/* Deterministic pseudo-random walk so the synthetic history is stable. */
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

interface Pt {
  t: number;
  p: number;
}

const seriesCache = new Map<string, Pt[]>();

/** Synthetic history for an asset+timeframe, ending just before "now". */
function baseSeries(asset: Asset, tf: Timeframe): Pt[] {
  const key = `${asset.id}-${tf}`;
  const cached = seriesCache.get(key);
  if (cached) return cached;
  // exactly one timeframe window of history, ending "now"
  const step = TF_MS[tf] / POINTS;
  const rnd = mulberry32(hash(asset.id + tf));
  const start = asset.price / (1 + asset.change24h / 100);
  const pts: Pt[] = [];
  const t0 = Date.now() - TF_MS[tf];
  let p = start;
  for (let i = 0; i < POINTS; i++) {
    p = p * (1 + ((rnd() - 0.485) * asset.volatility) / 8000);
    pts.push({ t: t0 + i * step, p });
  }
  // normalize so the last synthetic point sits near the live price
  const drift = asset.price / pts[pts.length - 1].p;
  pts.forEach((pt, i) => (pt.p = pt.p * (1 + (drift - 1) * (i / POINTS))));
  seriesCache.set(key, pts);
  return pts;
}

/**
 * Live chart: price line (or candles) + current price label, horizontal
 * entry-price lines and vertical expiry markers for every open trade on
 * the asset. Wheel or +/- buttons zoom; the tail follows the live feed.
 */
export function TradeChart({
  asset,
  timeframe,
  openTrades,
  height = 240,
  style = "line",
}: {
  asset: Asset;
  timeframe: Timeframe;
  openTrades: Trade[];
  height?: number;
  style?: "line" | "candles";
}) {
  const [zoom, setZoom] = useState(1);
  const liveRef = useRef<Pt[]>([]);
  const lastPrice = useRef(asset.price);

  // append live points on every price change
  useEffect(() => {
    if (asset.price !== lastPrice.current) {
      lastPrice.current = asset.price;
      const arr = liveRef.current;
      arr.push({ t: Date.now(), p: asset.price });
      if (arr.length > 90) arr.shift();
    }
  }, [asset.price]);

  const pts = useMemo(() => {
    const base = baseSeries(asset, timeframe).map((pt) => ({ ...pt }));
    const live = liveRef.current.filter((pt) => pt.t > base[base.length - 1].t);
    const all = [...base, ...live, { t: Date.now(), p: asset.price }];
    const window = TF_MS[timeframe] / zoom;
    const cutoff = Date.now() - window;
    return all.filter((pt) => pt.t >= cutoff);
  }, [asset, asset.price, timeframe, zoom]);

  const W = 320;
  const H = height;
  const padL = 4;
  const padR = 54;
  const padY = 10;

  const { path, area, xs, min, max, nowX } = useMemo(() => {
    if (pts.length < 2) return { path: "", area: "", xs: [] as number[], min: 0, max: 1, nowX: 0 };
    const tMin = pts[0].t;
    const tMax = pts[pts.length - 1].t;
    let lo = Infinity;
    let hi = -Infinity;
    for (const pt of pts) {
      lo = Math.min(lo, pt.p);
      hi = Math.max(hi, pt.p);
    }
    // include entry lines in the y-scale so markers never clip
    for (const tr of openTrades) {
      lo = Math.min(lo, tr.entryPrice);
      hi = Math.max(hi, tr.entryPrice);
    }
    const pad = (hi - lo) * 0.12 || hi * 0.001;
    lo -= pad;
    hi += pad;
    const x = (t: number) => padL + ((t - tMin) / Math.max(tMax - tMin, 1)) * (W - padL - padR);
    const y = (p: number) => padY + (1 - (p - lo) / Math.max(hi - lo, 1e-9)) * (H - 2 * padY);
    const coords = pts.map((pt) => [x(pt.t), y(pt.p)] as const);
    const d = coords.map(([cx, cy], i) => `${i === 0 ? "M" : "L"}${cx.toFixed(1)} ${cy.toFixed(1)}`).join(" ");
    const ar = `${d} L${coords[coords.length - 1][0].toFixed(1)} ${H - padY} L${coords[0][0].toFixed(1)} ${H - padY} Z`;
    return {
      path: d,
      area: ar,
      xs: coords[coords.length - 1] ? [coords[coords.length - 1][0], coords[coords.length - 1][1]] : [0, 0],
      min: lo,
      max: hi,
      nowX: x(Date.now()),
    };
  }, [pts, openTrades, H]);

  const y = (p: number) => padY + (1 - (p - min) / Math.max(max - min, 1e-9)) * (H - 2 * padY);
  const tMin = pts.length ? pts[0].t : 0;
  const tMax = pts.length ? pts[pts.length - 1].t : 1;
  const x = (t: number) => padL + ((t - tMin) / Math.max(tMax - tMin, 1)) * (W - padL - padR);

  const gridYs = [0.2, 0.4, 0.6, 0.8].map((f) => padY + f * (H - 2 * padY));
  const gridVals = gridYs.map((gy) => max - ((gy - padY) / (H - 2 * padY)) * (max - min));

  return (
    <div className="px-5">
      <div className="rounded-[18px] bg-olive-card/80 border border-cream/5 relative overflow-hidden">
        {/* zoom controls */}
        <div className="absolute top-2 right-2 z-10 flex gap-1">
          <button
            onClick={() => setZoom((z) => Math.min(z * 1.5, 6))}
            aria-label="Zoom in"
            className="w-6 h-6 rounded-full bg-olive-bg/70 border border-border flex items-center justify-center text-text-muted"
          >
            <Plus size={12} />
          </button>
          <button
            onClick={() => setZoom((z) => Math.max(z / 1.5, 1))}
            aria-label="Zoom out"
            className="w-6 h-6 rounded-full bg-olive-bg/70 border border-border flex items-center justify-center text-text-muted"
          >
            <Minus size={12} />
          </button>
        </div>

        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full block"
          style={{ height }}
          onWheel={(e) => {
            if (e.deltaY < 0) setZoom((z) => Math.min(z * 1.15, 6));
            else setZoom((z) => Math.max(z / 1.15, 1));
          }}
        >
          <defs>
            <linearGradient id={`grad-${asset.id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C9F53A" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#C9F53A" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* grid */}
          {gridYs.map((gy, i) => (
            <line key={i} x1={padL} y1={gy} x2={W - padR} y2={gy} stroke="#5A6450" strokeWidth="0.6" strokeDasharray="3 4" opacity="0.5" />
          ))}

          {style === "line" ? (
            <>
              <path d={area} fill={`url(#grad-${asset.id})`} />
              <path d={path} fill="none" stroke="#F1F4EB" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <Candles pts={pts} y={y} />
          )}

          {/* live price dot + line + label */}
          {xs.length === 2 && (
            <>
              <line x1={padL} y1={xs[1]} x2={W} y2={xs[1]} stroke="#C9F53A" strokeWidth="0.8" strokeDasharray="4 3" opacity="0.8" />
              <circle cx={xs[0]} cy={xs[1]} r="3" fill="#C9F53A" />
              <circle cx={xs[0]} cy={xs[1]} r="6" fill="#C9F53A" opacity="0.25" />
              <g transform={`translate(${W - padR + 4}, ${Math.min(Math.max(xs[1] - 9, 2), H - 20)})`}>
                <rect width="50" height="18" rx="5" fill="#C9F53A" />
                <text x="25" y="12.5" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#232B18">
                  {fmtPrice(asset.price)}
                </text>
              </g>
            </>
          )}

          {/* entry lines + expiry markers per open trade */}
          {openTrades.map((tr) => {
            const up = tr.direction === "up";
            const color = up ? "#C9F53A" : "#E55858";
            const ey = y(tr.entryPrice);
            const expX = x(Math.min(tr.expiresAt, tMax));
            const inWindow = tr.entryPrice >= min && tr.entryPrice <= max;
            return (
              <g key={tr.id}>
                {inWindow && (
                  <>
                    <line x1={padL} y1={ey} x2={W - padR} y2={ey} stroke={color} strokeWidth="1" strokeDasharray="5 3" opacity="0.85" />
                    <g transform={`translate(${padL + 2}, ${Math.min(Math.max(ey - 13, 2), H - 16)})`}>
                      <rect width="66" height="13" rx="4" fill={color} opacity="0.92" />
                      <text x="4" y="9.5" fontSize="7.5" fontWeight="700" fill={up ? "#232B18" : "#FFFFFF"}>
                        {up ? "▲" : "▼"} ENTRY {fmtPrice(tr.entryPrice)}
                      </text>
                    </g>
                  </>
                )}
                {tr.expiresAt <= tMax && (
                  <>
                    <line x1={expX} y1={padY} x2={expX} y2={H - padY} stroke="#EDF1E6" strokeWidth="0.8" strokeDasharray="2 3" opacity="0.5" />
                    <path d={`M${expX} ${H - padY} l-3.5 -6 h7 z`} fill="#EDF1E6" opacity="0.7" />
                  </>
                )}
              </g>
            );
          })}

          {/* now marker */}
          {nowX > padL && nowX < W - padR && (
            <line x1={nowX} y1={padY} x2={nowX} y2={H - padY} stroke="#9AA48D" strokeWidth="0.6" opacity="0.4" />
          )}
        </svg>

        {/* x labels */}
        <div className="flex justify-between px-3 pb-1.5 pt-0.5 text-[9px] text-text-dim tabular-nums">
          {[1, 0.66, 0.33, 0].map((f) => (
            <span key={f}>
              {new Date(Date.now() - f * (TF_MS[timeframe] / zoom)).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Bucket the point series into OHLC candles. */
function Candles({ pts, y }: { pts: Pt[]; y: (p: number) => number }) {
  const buckets = 36;
  const size = Math.max(1, Math.floor(pts.length / buckets));
  const candles: { o: number; h: number; l: number; c: number; xc: number }[] = [];
  for (let i = 0; i + size <= pts.length; i += size) {
    const slice = pts.slice(i, i + size);
    candles.push({
      o: slice[0].p,
      c: slice[slice.length - 1].p,
      h: Math.max(...slice.map((p) => p.p)),
      l: Math.min(...slice.map((p) => p.p)),
      xc: slice[Math.floor(slice.length / 2)].t,
    });
  }
  const slot = (320 - 4 - 54) / buckets;
  const xOf = (t: number, tMin: number, tMax: number) => 4 + ((t - tMin) / Math.max(tMax - tMin, 1)) * (320 - 4 - 54);
  const tMin = pts[0]?.t ?? 0;
  const tMax = pts[pts.length - 1]?.t ?? 1;
  const bw = Math.max(2.4, slot * 0.62);
  return (
    <g>
      {candles.map((c, i) => {
        const up = c.c >= c.o;
        const color = up ? "#C9F53A" : "#E55858";
        const cx = xOf(c.xc, tMin, tMax);
        const yO = y(c.o);
        const yC = y(c.c);
        const top = Math.min(yO, yC);
        const bh = Math.max(1, Math.abs(yC - yO));
        return (
          <g key={i}>
            <line x1={cx} y1={y(c.h)} x2={cx} y2={y(c.l)} stroke={color} strokeWidth="0.9" opacity="0.85" />
            <rect x={cx - bw / 2} y={top} width={bw} height={bh} fill={color} rx="0.8" opacity="0.95" />
          </g>
        );
      })}
    </g>
  );
}
