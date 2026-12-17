import { Activity, AlertTriangle, CloudSun, Wind, Zap } from "lucide-react";

export default function KpiCards({ summary }) {
  if (!summary) return null;

  const spread = summary.price_spread_eur_mwh ?? 0;
  const imbalance = summary.net_imbalance_mwh ?? 0;
  const isShort = imbalance > 0;

  const cards = [
    {
      label: "Day-Ahead Price (DE-LU)",
      value: `${summary.day_ahead_price_eur_mwh?.toFixed(2) ?? "—"} €/MWh`,
      sub: "EPEX / SMARD 15-min benchmark",
      icon: Zap,
      accent: "text-blue-400",
    },
    {
      label: "Imbalance Price Proxy",
      value: `${summary.imbalance_price_proxy_eur_mwh?.toFixed(2) ?? "—"} €/MWh`,
      sub: `Spread: ${spread >= 0 ? "+" : ""}${spread.toFixed(2)} €/MWh`,
      icon: Activity,
      accent: spread > 0 ? "text-amber-400" : "text-emerald-400",
    },
    {
      label: "Net Grid Imbalance",
      value: `${imbalance >= 0 ? "+" : ""}${imbalance.toFixed(0)} MWh`,
      sub: isShort ? "Grid Short (Upward Pressure)" : "Grid Long (Surplus)",
      icon: AlertTriangle,
      accent: isShort ? "text-rose-400" : "text-cyan-400",
    },
    {
      label: "DE Hub Wind (100m)",
      value: `${summary.wind_speed_100m_ms?.toFixed(1) ?? "—"} m/s`,
      sub: `Solar: ${summary.shortwave_radiation_wm2?.toFixed(0) ?? "—"} W/m² | ${summary.temperature_2m_c?.toFixed(1) ?? "—"}°C`,
      icon: Wind,
      accent: "text-teal-400",
    },
    {
      label: "Active Anomaly Alerts",
      value: summary.active_alerts_24h ?? 0,
      sub: "Rolling z-score & negative price triggers",
      icon: CloudSun,
      accent: (summary.active_alerts_24h ?? 0) > 0 ? "text-rose-400" : "text-slate-400",
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {card.label}
              </span>
              <Icon className={`h-4 w-4 ${card.accent}`} />
            </div>
            <div className="mt-2 text-2xl font-bold text-slate-100">{card.value}</div>
            <div className="mt-1 text-xs text-slate-400">{card.sub}</div>
          </div>
        );
      })}
    </div>
  );
}
