import { Activity, AlertTriangle, BellRing, Wind, Zap } from "lucide-react";

function formatNumber(val, decimals = 2, suffix = "", signed = false) {
  if (typeof val !== "number" || Number.isNaN(val)) return "—";
  const sign = signed && val > 0 ? "+" : "";
  return `${sign}${val.toFixed(decimals)}${suffix}`;
}

export default function KpiCards({ summary }) {
  if (!summary) return null;

  const spread = summary.price_spread_eur_mwh;
  const imbalance = summary.net_imbalance_mwh;
  const activeAlerts = summary.active_alerts_24h ?? 0;
  const isShort = typeof imbalance === "number" && imbalance > 0;
  const hasPositiveSpread = typeof spread === "number" && spread > 0;

  const cards = [
    {
      label: "Day-Ahead Price (DE-LU)",
      value: formatNumber(summary.day_ahead_price_eur_mwh, 2, " €/MWh"),
      sub: "EPEX / SMARD 15-min benchmark",
      icon: Zap,
      accent: "text-blue-400",
      iconBg: "bg-blue-500/10 border-blue-500/20",
      borderHover: "hover:border-blue-500/40",
      topAccent: "bg-blue-500",
    },
    {
      label: "Imbalance Price Proxy",
      value: formatNumber(summary.imbalance_price_proxy_eur_mwh, 2, " €/MWh"),
      sub: `Spread: ${formatNumber(spread, 2, " €/MWh", true)}`,
      icon: Activity,
      accent: hasPositiveSpread ? "text-amber-400" : "text-emerald-400",
      iconBg: hasPositiveSpread
        ? "bg-amber-500/10 border-amber-500/20"
        : "bg-emerald-500/10 border-emerald-500/20",
      borderHover: hasPositiveSpread
        ? "hover:border-amber-500/40"
        : "hover:border-emerald-500/40",
      topAccent: hasPositiveSpread ? "bg-amber-500" : "bg-emerald-500",
    },
    {
      label: "Net Grid Imbalance",
      value: formatNumber(imbalance, 0, " MWh", true),
      sub:
        typeof imbalance === "number"
          ? isShort
            ? "Grid Short (Upward Pressure)"
            : "Grid Long (Surplus)"
          : "No imbalance data",
      icon: AlertTriangle,
      accent: isShort ? "text-rose-400" : "text-cyan-400",
      iconBg: isShort
        ? "bg-rose-500/10 border-rose-500/20"
        : "bg-cyan-500/10 border-cyan-500/20",
      borderHover: isShort
        ? "hover:border-rose-500/40"
        : "hover:border-cyan-500/40",
      topAccent: isShort ? "bg-rose-500" : "bg-cyan-400",
    },
    {
      label: "DE Hub Wind (100m)",
      value: formatNumber(summary.wind_speed_100m_ms, 1, " m/s"),
      sub: `Solar: ${formatNumber(summary.shortwave_radiation_wm2, 0, " W/m²")} | ${formatNumber(summary.temperature_2m_c, 1, "°C")}`,
      icon: Wind,
      accent: "text-teal-400",
      iconBg: "bg-teal-500/10 border-teal-500/20",
      borderHover: "hover:border-teal-500/40",
      topAccent: "bg-teal-400",
    },
    {
      label: "Active Anomaly Alerts",
      value: activeAlerts,
      sub: "Rolling z-score & negative price triggers",
      icon: BellRing,
      accent: activeAlerts > 0 ? "text-rose-400" : "text-slate-400",
      iconBg:
        activeAlerts > 0
          ? "bg-rose-500/15 border-rose-500/30"
          : "bg-slate-800 border-slate-700",
      borderHover:
        activeAlerts > 0
          ? "hover:border-rose-500/50"
          : "hover:border-slate-700",
      topAccent: activeAlerts > 0 ? "bg-rose-500" : "bg-slate-600",
      pulse: activeAlerts > 0,
    },
  ];

  return (
    <>
      <style>{`
        @keyframes kpiCardIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .kpi-card-enter {
          animation: kpiCardIn 240ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              style={{ animationDelay: `${idx * 45}ms` }}
              className={`kpi-card-enter group relative overflow-hidden rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-slate-900 ${card.borderHover}`}
            >
              {/* Subtle top accent bar */}
              <div
                className={`absolute inset-x-0 top-0 h-[2px] opacity-60 transition-opacity group-hover:opacity-100 ${card.topAccent}`}
              />

              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                  {card.label}
                </span>
                <div
                  className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${card.iconBg}`}
                >
                  {card.pulse && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
                    </span>
                  )}
                  <Icon className={`h-3.5 w-3.5 ${card.accent}`} />
                </div>
              </div>

              <div className="mt-2.5 font-mono text-2xl font-bold tracking-tight text-slate-100">
                {card.value}
              </div>
              <div className="mt-1 text-xs text-slate-400">{card.sub}</div>
            </div>
          );
        })}
      </div>
    </>
  );
}