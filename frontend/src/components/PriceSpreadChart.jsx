import { useMemo, useState } from "react";
import {
  Area,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

function formatSignedEur(val, decimals = 1) {
  if (typeof val !== "number" || Number.isNaN(val)) return "—";
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(decimals)} €/MWh`;
}

function CustomPriceTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;

  const pt = payload[0]?.payload;
  const da = pt?.day_ahead_price_eur_mwh;
  const imb = pt?.imbalance_price_proxy_eur_mwh;
  const computedSpread =
    typeof pt?.price_spread_eur_mwh === "number"
      ? pt.price_spread_eur_mwh
      : typeof imb === "number" && typeof da === "number"
        ? imb - da
        : null;

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900/95 p-3 text-xs shadow-xl backdrop-blur">
      <div className="mb-2 border-b border-slate-800 pb-1.5 font-medium text-slate-200">
        {pt?.fullTime || ""}
      </div>

      <div className="space-y-1.5">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-mono font-medium text-slate-100">
              {typeof entry.value === "number"
                ? `${entry.value.toFixed(2)} €/MWh`
                : "—"}
            </span>
          </div>
        ))}

        {typeof computedSpread === "number" && (
          <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-slate-800/80 pt-1.5 text-[11px]">
            <span className="text-slate-400">Spread (Imbalance − DA)</span>
            <span
              className={`font-mono font-semibold ${
                computedSpread >= 0 ? "text-rose-400" : "text-emerald-400"
              }`}
            >
              {formatSignedEur(computedSpread, 2)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function CustomSpreadTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;

  const pt = payload[0]?.payload;
  const spread = pt?.price_spread_eur_mwh;
  const isPositive = typeof spread === "number" && spread >= 0;

  return (
    <div className="rounded-lg border border-slate-700 bg-slate-900/95 p-3 text-xs shadow-xl backdrop-blur">
      <div className="mb-1.5 border-b border-slate-800 pb-1 font-medium text-slate-200">
        {pt?.fullTime || ""}
      </div>
      <div className="flex items-center justify-between gap-4">
        <span className="text-slate-300">
          {isPositive ? "Shortage Premium" : "Renewable Surplus Discount"}
        </span>
        <span
          className={`font-mono font-semibold ${
            isPositive ? "text-rose-400" : "text-emerald-400"
          }`}
        >
          {formatSignedEur(spread, 2)}
        </span>
      </div>
    </div>
  );
}

export default function PriceSpreadChart({ series = [] }) {
  const [hiddenSeries, setHiddenSeries] = useState({});

  const chartData = useMemo(() => {
    const spanHours =
      series.length > 1
        ? (new Date(series[series.length - 1].interval_start) -
            new Date(series[0].interval_start)) /
          3600000
        : 0;
    const includeDate = spanHours > 26;

    return series.map((pt) => {
      const d = new Date(pt.interval_start);
      const timeOnly = d.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
      const timeLabel = includeDate
        ? `${d.toLocaleDateString([], { month: "short", day: "numeric" })} ${timeOnly}`
        : timeOnly;

      return {
        ...pt,
        timeLabel,
        fullTime: d.toLocaleString(),
      };
    });
  }, [series]);

  const toggleSeries = (entry) => {
    const key = entry?.dataKey;
    if (!key) return;
    setHiddenSeries((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes spreadChartIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .spread-chart-enter {
          animation: spreadChartIn 280ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* 1. Day-Ahead vs Imbalance Price Proxy */}
      <section className="spread-chart-enter rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition-colors hover:border-slate-700/80">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Day-Ahead vs. Estimated Imbalance Price (€/MWh)
            </h2>
            <p className="text-xs text-slate-400">
              15-minute DE-LU market benchmark vs. physical residual load settlement proxy
            </p>
          </div>
          <span className="text-[11px] text-slate-500">Click legend to toggle</span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 16, left: 4, bottom: 0 }}
            >
              <defs>
                <linearGradient id="imbalancePriceGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
                </linearGradient>
              </defs>

              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="timeLabel"
                stroke="#64748b"
                fontSize={11}
                minTickGap={28}
                tickLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                unit="€"
                tickLine={false}
              />
              <Tooltip
                content={<CustomPriceTooltip />}
                cursor={{ stroke: "#475569", strokeWidth: 1, strokeDasharray: "4 4" }}
              />
              <Legend
                onClick={toggleSeries}
                wrapperStyle={{ fontSize: "12px", cursor: "pointer", paddingTop: "6px" }}
                formatter={(value, entry) => (
                  <span
                    className={
                      hiddenSeries[entry?.dataKey]
                        ? "text-slate-500 line-through"
                        : "text-slate-300"
                    }
                  >
                    {value}
                  </span>
                )}
              />
              <Area
                type="monotone"
                dataKey="imbalance_price_proxy_eur_mwh"
                name="Imbalance Price Proxy (€/MWh)"
                hide={!!hiddenSeries.imbalance_price_proxy_eur_mwh}
                stroke="#f59e0b"
                fill="url(#imbalancePriceGrad)"
                strokeWidth={2}
                isAnimationActive={true}
                animationDuration={650}
                animationEasing="ease-out"
              />
              <Line
                type="monotone"
                dataKey="day_ahead_price_eur_mwh"
                name="Day-Ahead Price (€/MWh)"
                hide={!!hiddenSeries.day_ahead_price_eur_mwh}
                stroke="#3b82f6"
                strokeWidth={2.2}
                dot={false}
                activeDot={{ r: 4, fill: "#3b82f6", stroke: "#0f172a", strokeWidth: 2 }}
                isAnimationActive={true}
                animationDuration={750}
                animationEasing="ease-out"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* 2. Price Spread Indicator Bars */}
      <section
        style={{ animationDelay: "80ms" }}
        className="spread-chart-enter rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition-colors hover:border-slate-700/80"
      >
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Imbalance Price Spread Indicator (€/MWh)
            </h2>
            <p className="text-xs text-slate-400">
              Positive = upward shortage premium • Negative = downward renewable surplus discount
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1.5 text-rose-300">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              Shortage (+)
            </span>
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Surplus (−)
            </span>
          </div>
        </div>

        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 8, right: 16, left: 4, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis
                dataKey="timeLabel"
                stroke="#64748b"
                fontSize={11}
                minTickGap={28}
                tickLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={11}
                unit="€"
                tickLine={false}
              />
              <Tooltip
                content={<CustomSpreadTooltip />}
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
              />
              <ReferenceLine y={0} stroke="#64748b" strokeDasharray="2 2" />
              <Bar
                dataKey="price_spread_eur_mwh"
                name="Price Spread (€/MWh)"
                radius={[3, 3, 0, 0]}
                isAnimationActive={true}
                animationDuration={650}
                animationEasing="ease-out"
              >
                {chartData.map((entry, idx) => (
                  <Cell
                    key={`cell-${entry.interval_start ?? idx}`}
                    fill={(entry.price_spread_eur_mwh ?? 0) >= 0 ? "#f43f5e" : "#10b981"}
                  />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}