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

export default function GridWeatherChart({ series = [] }) {
  const chartData = series.map((pt) => ({
    ...pt,
    timeLabel: new Date(pt.interval_start).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    fullTime: new Date(pt.interval_start).toLocaleString(),
  }));

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="mb-4">
        <h2 className="text-sm font-semibold text-slate-100">
          Physical Grid Load, Renewables & 100m Hub Wind Speed
        </h2>
        <p className="text-xs text-slate-400">
          SMARD 15-min generation/demand (MWh) correlated with Open-Meteo wind speed (m/s)
        </p>
      </div>

      <div className="h-60 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={chartData} margin={{ top: 5, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
            <XAxis dataKey="timeLabel" stroke="#64748b" fontSize={11} minTickGap={24} />
            <YAxis yAxisId="mwh" stroke="#64748b" fontSize={11} />
            <YAxis yAxisId="wind" orientation="right" stroke="#2dd4bf" fontSize={11} unit="m/s" />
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
              yAxisId="mwh"
              type="monotone"
              dataKey="actual_load_mwh"
              name="Actual Load (MWh)"
              stroke="#6366f1"
              fill="#6366f1"
              fillOpacity={0.12}
              strokeWidth={2}
            />
            <Area
              yAxisId="mwh"
              type="monotone"
              dataKey="actual_renewables_mwh"
              name="Actual Wind + Solar (MWh)"
              stroke="#22c55e"
              fill="#22c55e"
              fillOpacity={0.18}
              strokeWidth={2}
            />
            <Line
              yAxisId="wind"
              type="monotone"
              dataKey="wind_speed_100m_ms"
              name="DE Hub Wind 100m (m/s)"
              stroke="#2dd4bf"
              strokeWidth={2}
              dot={false}
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
