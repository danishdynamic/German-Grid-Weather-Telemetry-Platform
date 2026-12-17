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

function formatTime(isoStr) {
  const d = new Date(isoStr);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function PriceSpreadChart({ series = [] }) {
  const chartData = series.map((pt) => ({
    ...pt,
    timeLabel: formatTime(pt.interval_start),
    fullTime: new Date(pt.interval_start).toLocaleString(),
  }));

  return (
    <div className="space-y-6">
      {/* 1. Day-Ahead vs Imbalance Price Proxy */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Day-Ahead vs. Estimated Imbalance Price (€/MWh)
            </h2>
            <p className="text-xs text-slate-400">
              15-minute DE-LU market benchmark vs. physical residual load settlement proxy
            </p>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} minTickGap={24} />
              <YAxis stroke="#64748b" fontSize={11} unit="€" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime || ""}
              />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Area
                type="monotone"
                dataKey="imbalance_price_proxy_eur_mwh"
                name="Imbalance Price Proxy (€/MWh)"
                stroke="#f59e0b"
                fill="#f59e0b"
                fillOpacity={0.12}
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="day_ahead_price_eur_mwh"
                name="Day-Ahead Price (€/MWh)"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 2. Price Spread Indicator Bars */}
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
        <div className="mb-4">
          <h2 className="text-sm font-semibold text-slate-100">
            Imbalance Price Spread Indicator (€/MWh)
          </h2>
          <p className="text-xs text-slate-400">
            Positive = upward shortage premium • Negative = downward renewable surplus discount
          </p>
        </div>

        <div className="h-44 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} minTickGap={24} />
              <YAxis stroke="#64748b" fontSize={11} unit="€" />
              <Tooltip
                contentStyle={{
                  backgroundColor: "#0f172a",
                  borderColor: "#334155",
                  borderRadius: "8px",
                  fontSize: "12px",
                }}
                labelFormatter={(_, payload) => payload?.[0]?.payload?.fullTime || ""}
              />
              <ReferenceLine y={0} stroke="#475569" />
              <Bar dataKey="price_spread_eur_mwh" name="Price Spread (€/MWh)" radius={[3, 3, 0, 0]}>
                {chartData.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={(entry.price_spread_eur_mwh ?? 0) >= 0 ? "#f43f5e" : "#10b981"}
                  />
                ))}
              </Bar>
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
