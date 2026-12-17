import { useMemo, useState } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const SERIES_KEYS = {
  actual_load_mwh: "Actual Load (MWh)",
  actual_renewables_mwh: "Actual Wind + Solar (MWh)",
  wind_speed_100m_ms: "DE Hub Wind 100m (m/s)",
};

function CustomGridTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;

  const pt = payload[0]?.payload;
  const hasLoad = typeof pt?.actual_load_mwh === "number";
  const hasRen = typeof pt?.actual_renewables_mwh === "number";
  const residualLoad = hasLoad && hasRen ? pt.actual_load_mwh - pt.actual_renewables_mwh : null;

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
                ? `${entry.value.toLocaleString([], {
                    maximumFractionDigits: 1,
                  })}${entry.dataKey === "wind_speed_100m_ms" ? " m/s" : " MWh"}`
                : "—"}
            </span>
          </div>
        ))}

        {typeof residualLoad === "number" && (
          <div className="mt-1.5 flex items-center justify-between gap-4 border-t border-slate-800/80 pt-1.5 text-[11px]">
            <span className="text-slate-400">Implied Residual Load</span>
            <span className="font-mono text-amber-300">
              {residualLoad.toLocaleString([], { maximumFractionDigits: 0 })} MWh
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function GridWeatherChart({ series = [] }) {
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
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 transition-colors hover:border-slate-700/80">
      <style>{`
        @keyframes chartFadeIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .chart-card-enter {
          animation: chartFadeIn 280ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      <div className="chart-card-enter mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Physical Grid Load, Renewables & 100m Hub Wind Speed
          </h2>
          <p className="text-xs text-slate-400">
            SMARD 15-min generation/demand (MWh) correlated with Open-Meteo wind speed (m/s)
          </p>
        </div>
        <span className="text-[11px] text-slate-500">Click legend to toggle</span>
      </div>

      <div className="chart-card-enter h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            data={chartData}
            margin={{ top: 8, right: 16, left: 4, bottom: 0 }}
          >
            <defs>
              <linearGradient id="loadAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6366f1" stopOpacity={0.28} />
                <stop offset="95%" stopColor="#6366f1" stopOpacity={0.02} />
              </linearGradient>
              <linearGradient id="renewablesAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0.02} />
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
              yAxisId="mwh"
              stroke="#64748b"
              fontSize={11}
              tickLine={false}
              tickFormatter={(v) => `${Math.round(v / 1000)}k`}
            />
            <YAxis
              yAxisId="wind"
              orientation="right"
              stroke="#2dd4bf"
              fontSize={11}
              unit=" m/s"
              tickLine={false}
            />

            <Tooltip
              content={<CustomGridTooltip />}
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
              yAxisId="mwh"
              type="monotone"
              dataKey="actual_load_mwh"
              name={SERIES_KEYS.actual_load_mwh}
              hide={!!hiddenSeries.actual_load_mwh}
              stroke="#6366f1"
              fill="url(#loadAreaGrad)"
              strokeWidth={2}
              isAnimationActive={true}
              animationDuration={650}
              animationEasing="ease-out"
            />
            <Area
              yAxisId="mwh"
              type="monotone"
              dataKey="actual_renewables_mwh"
              name={SERIES_KEYS.actual_renewables_mwh}
              hide={!!hiddenSeries.actual_renewables_mwh}
              stroke="#22c55e"
              fill="url(#renewablesAreaGrad)"
              strokeWidth={2}
              isAnimationActive={true}
              animationDuration={750}
              animationEasing="ease-out"
            />
            <Line
              yAxisId="wind"
              type="monotone"
              dataKey="wind_speed_100m_ms"
              name={SERIES_KEYS.wind_speed_100m_ms}
              hide={!!hiddenSeries.wind_speed_100m_ms}
              stroke="#2dd4bf"
              strokeWidth={2.2}
              dot={false}
              activeDot={{ r: 4, fill: "#2dd4bf", stroke: "#0f172a", strokeWidth: 2 }}
              isAnimationActive={true}
              animationDuration={850}
              animationEasing="ease-out"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </section>
  );
}