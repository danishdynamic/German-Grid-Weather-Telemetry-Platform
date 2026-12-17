import { useState } from "react";
import { AlertOctagon, AlertTriangle, CheckCircle2, Flame, Snowflake } from "lucide-react";

const ALERT_META = {
  GRID_SHORT_SPIKE: {
    label: "Grid Shortage Spike",
    icon: Flame,
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  },
  GRID_SURPLUS_SPIKE: {
    label: "Grid Surplus Spike",
    icon: Snowflake,
    badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
  },
  NEGATIVE_PRICE_RISK: {
    label: "Negative Price Risk",
    icon: AlertOctagon,
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
};

export default function AnomalyAlertsFeed({ alerts = [] }) {
  const [filter, setFilter] = useState("ALL"); // "ALL" | "CRITICAL" | "WARNING"

  const filteredAlerts = alerts.filter((item) =>
    filter === "ALL" ? true : item.severity === filter
  );

  const criticalCount = alerts.filter((a) => a.severity === "CRITICAL").length;
  const warningCount = alerts.filter((a) => a.severity === "WARNING").length;

  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      {/* Header & Filter Pills */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Grid Anomaly & Spread Alerts
          </h2>
          <p className="text-xs text-slate-400">
            Rolling z-score & negative settlement triggers
          </p>
        </div>

        <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px]">
          {[
            { key: "ALL", label: `All (${alerts.length})` },
            { key: "CRITICAL", label: `Crit (${criticalCount})` },
            { key: "WARNING", label: `Warn (${warningCount})` },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`rounded-md px-2 py-1 font-medium transition ${
                filter === tab.key
                  ? "bg-slate-800 text-slate-100"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Alert List */}
      {filteredAlerts.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 py-12 text-center">
          <CheckCircle2 className="h-7 w-7 text-emerald-400" />
          <p className="mt-2 text-xs font-medium text-slate-300">
            No {filter !== "ALL" ? filter.toLowerCase() : ""} anomalies detected
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Residual load deviations are within normal bounds
          </p>
        </div>
      ) : (
        <div className="max-h-[680px] space-y-3 overflow-y-auto pr-1">
          {filteredAlerts.map((alert, idx) => {
            const meta = ALERT_META[alert.alert_type] || {
              label: alert.alert_type,
              icon: AlertTriangle,
              badgeClass: "bg-slate-800 text-slate-300 border-slate-700",
            };
            const Icon = meta.icon;
            const isCritical = alert.severity === "CRITICAL";
            const intervalTime = new Date(alert.interval_start).toLocaleString([], {
              month: "short",
              day: "2-digit",
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={`${alert.interval_start}-${alert.alert_type}-${idx}`}
                className={`rounded-lg border p-3.5 transition ${
                  isCritical
                    ? "border-rose-500/40 bg-rose-950/20"
                    : "border-slate-800 bg-slate-950/60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                  >
                    <Icon className="h-3 w-3" />
                    {meta.label}
                  </span>

                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${
                      isCritical
                        ? "bg-rose-500/20 text-rose-300"
                        : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {alert.severity}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-200">
                  {alert.message}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                  <span>{intervalTime}</span>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-slate-300">z={alert.z_score >= 0 ? "+" : ""}{alert.z_score.toFixed(2)}</span>
                    <span>•</span>
                    <span
                      className={
                        alert.price_spread_eur_mwh >= 0 ? "text-rose-400" : "text-emerald-400"
                      }
                    >
                      {alert.price_spread_eur_mwh >= 0 ? "+" : ""}
                      {alert.price_spread_eur_mwh.toFixed(1)} €/MWh
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
