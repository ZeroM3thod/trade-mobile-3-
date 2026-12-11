"use client";

/**
 * BarChart — paired vertical bars (white + volt green) for the Home screen.
 */
export function BarChart() {
  // 6 pairs of bars Mon-Sat
  const data = [
    { white: 38, green: 52 },
    { white: 64, green: 78 },
    { white: 28, green: 44 },
    { white: 72, green: 90 },
    { white: 46, green: 60 },
    { white: 56, green: 70 },
    { white: 34, green: 48 },
  ];
  const labels = ["M", "S", "T", "W", "T", "F", "S"];
  const maxH = 90;

  return (
    <div className="px-7 pt-2">
      <div className="flex items-end justify-between gap-3 h-[110px]">
        {data.map((d, i) => (
          <div key={i} className="flex items-end gap-1.5 flex-1 justify-center h-full">
            <div
              className="w-[10px] rounded-full bg-cream/85"
              style={{ height: `${(d.white / maxH) * 100}%` }}
            />
            <div
              className="w-[10px] rounded-full bg-volt"
              style={{ height: `${(d.green / maxH) * 100}%` }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between mt-2 px-1">
        {labels.map((l, i) => (
          <span key={i} className="text-[11px] text-text-muted w-4 text-center font-medium">{l}</span>
        ))}
      </div>
    </div>
  );
}

/**
 * LineChart — Amazon stock detail line chart with gridlines and tooltip.
 */
export function LineChart() {
  // build a path that drops then recovers (matches image description)
  // viewBox 0 0 280 130; x from 08:00 to 12:00
  const w = 280;
  const h = 130;
  const padY = 8;
  // points: x%, y (0 = top, h = bottom). Start ~30, rise to ~20, drop to ~95, recover to ~45
  const pts = [
    [5, 60], [15, 38], [25, 28], [35, 32], [45, 22],
    [55, 30], [62, 70], [68, 95], [74, 80], [82, 50],
    [90, 38], [95, 30],
  ];
  const path = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0] * w / 100} ${p[1]}`).join(" ");
  // vertical marker near the drop (~ x=62%)
  const markerX = pts[6][0] * w / 100;
  const markerY = pts[6][1];

  const yLabels = ["80.00", "70.00", "60.00", "50.00", "40.00"];
  const xLabels = ["08:00", "09:00", "10:00", "11:00", "12:00"];

  return (
    <div className="px-5 pt-3">
      <div className="rounded-[18px] bg-olive-card/80 px-3 pt-4 pb-2 relative">
        <div className="flex">
          {/* Y axis labels */}
          <div className="flex flex-col justify-between h-[130px] pr-2 text-[9px] text-text-dim tabular-nums">
            {yLabels.map((y) => <span key={y}>{y}</span>)}
          </div>
          {/* chart */}
          <div className="relative flex-1">
            <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-[130px]" preserveAspectRatio="none">
              {/* horizontal dashed gridlines */}
              {[20, 50, 80, 110].map((y, i) => (
                <line key={i} x1="0" y1={y} x2={w} y2={y}
                  stroke="#5A6450" strokeWidth="0.6" strokeDasharray="3 3" opacity="0.55" />
              ))}
              {/* vertical dashed marker */}
              <line x1={markerX} y1={padY} x2={markerX} y2={h - padY}
                stroke="#C9F53A" strokeWidth="0.8" strokeDasharray="3 3" opacity="0.7" />
              {/* line */}
              <path d={path} stroke="#F1F4EB" strokeWidth="1.8" fill="none"
                strokeLinecap="round" strokeLinejoin="round" />
              {/* marker dot */}
              <circle cx={markerX} cy={markerY} r="2.5" fill="#C9F53A" />
            </svg>

            {/* Tooltip */}
            <div className="absolute left-[58%] top-[8px] bg-[#4A5440]/90 backdrop-blur rounded-lg px-2 py-1 text-[10px] text-text-primary leading-tight whitespace-nowrap">
              <div className="font-semibold tabular-nums">$86,92</div>
              <div className="text-volt tabular-nums">+2.88 (+0.12%)</div>
            </div>
          </div>
        </div>
        {/* X axis labels */}
        <div className="flex justify-between mt-1 pl-8 pr-1 text-[9px] text-text-dim tabular-nums">
          {xLabels.map((x) => <span key={x}>{x}</span>)}
        </div>
      </div>
    </div>
  );
}

/**
 * Sparkline — small area chart used in asset cards and portfolio cards.
 * variant: "light" => olive-green stroke on cream bg; "dark" => white stroke on green/olive bg.
 */
export function Sparkline({
  variant = "light",
  className = "",
}: { variant?: "light" | "dark"; className?: string }) {
  const w = 90, h = 32;
  const pts = variant === "light"
    ? [[5, 24], [20, 18], [35, 22], [50, 12], [65, 16], [80, 8]]
    : [[5, 22], [20, 14], [35, 18], [50, 10], [65, 14], [80, 6]];
  const line = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0]} ${p[1]}`).join(" ");
  const area = `${line} L ${w} ${h} L 0 ${h} Z`;
  const stroke = variant === "light" ? "#7FA22B" : "#FFFFFF";
  const fill = variant === "light" ? "rgba(127,162,43,0.18)" : "rgba(255,255,255,0.18)";

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={className} preserveAspectRatio="none">
      <path d={area} fill={fill} />
      <path d={line} stroke={stroke} strokeWidth="1.6" fill="none"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
