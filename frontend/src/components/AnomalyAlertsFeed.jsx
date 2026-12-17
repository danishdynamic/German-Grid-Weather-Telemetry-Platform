import { useMemo, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  Flame,
  Snowflake,
} from "lucide-react";

const ALERT_META = {
  GRID_SHORT_SPIKE: {
    label: "Grid Shortage Spike",
    icon: Flame,
    badgeClass: "bg-rose-500/15 text-rose-300 border-rose-500/30",
    accentBorder: "border-l-rose-500",
  },
  GRID_SURPLUS_SPIKE: {
    label: "Grid Surplus Spike",
    icon: Snowflake,
    badgeClass: "bg-cyan-500/15 text-cyan-300 border-cyan-500/30",
    accentBorder: "border-l-cyan-400",
  },
  NEGATIVE_PRICE_RISK: {
    label: "Negative Price Risk",
    icon: AlertOctagon,
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    accentBorder: "border-l-amber-400",
  },
};

function formatSigned(val, decimals = 2, suffix = "") {
  if (typeof val !== "number" || Number.isNaN(val)) return "—";
  const sign = val > 0 ? "+" : "";
  return `${sign}${val.toFixed(decimals)}${suffix}`;
}

function formatRelativeAge(isoString) {
  if (!isoString) return "";
  const ts = new Date(isoString).getTime();
  if (Number.isNaN(ts)) return "";
  const diffMin = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (diffMin < 1) return "just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  return `${Math.floor(diffHrs / 24)}d ago`;
}

export default function AnomalyAlertsFeed({ alerts = [] }) {
  const [severityFilter, setSeverityFilter] = useState("ALL"); // "ALL" | "CRITICAL" | "WARNING"
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [expandedKey, setExpandedKey] = useState(null);

  const { criticalCount, warningCount, filteredAlerts } = useMemo(() => {
    let crit = 0;
    let warn = 0;
    for (const a of alerts) {
      if (a.severity === "CRITICAL") crit += 1;
      else if (a.severity === "WARNING") warn += 1;
    }

    const list = alerts.filter((item) => {
      const matchesSeverity =
        severityFilter === "ALL" ? true : item.severity === severityFilter;
      const matchesType =
        typeFilter === "ALL" ? true : item.alert_type === typeFilter;
      return matchesSeverity && matchesType;
    });

    return { criticalCount: crit, warningCount: warn, filteredAlerts: list };
  }, [alerts, severityFilter, typeFilter]);

  return (
    <section className="flex h-full flex-col rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      <style>{`
        @keyframes feedCardIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .feed-card-enter {
          animation: feedCardIn 220ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* Header & Severity Pills */}
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">
            Grid Anomaly & Spread Alerts
          </h2>
          <p className="text-xs text-slate-400">
            Rolling z-score & negative settlement triggers
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Filter alerts by severity"
          className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-[11px]"
        >
          {[
            { key: "ALL", label: `All (${alerts.length})` },
            { key: "CRITICAL", label: `Crit (${criticalCount})` },
            { key: "WARNING", label: `Warn (${warningCount})` },
          ].map((tab) => {
            const active = severityFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSeverityFilter(tab.key)}
                className={`rounded-md px-2 py-1 font-medium transition ${
                  active
                    ? "bg-slate-800 text-slate-100 shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Secondary Type Filter */}
      <div className="mb-4 flex flex-wrap items-center gap-1.5">
        {[
          { key: "ALL", label: "All Types" },
          { key: "GRID_SHORT_SPIKE", label: "Shortage" },
          { key: "GRID_SURPLUS_SPIKE", label: "Surplus" },
          { key: "NEGATIVE_PRICE_RISK", label: "Neg. Price" },
        ].map((chip) => {
          const active = typeFilter === chip.key;
          return (
            <button
              key={chip.key}
              type="button"
              onClick={() => setTypeFilter(chip.key)}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                active
                  ? "border-blue-500/50 bg-blue-500/15 text-blue-200"
                  : "border-slate-800 bg-slate-950/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Scrollable Alert List */}
      {filteredAlerts.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-lg border border-dashed border-slate-800 bg-slate-950/40 px-4 py-12 text-center">
          <CheckCircle2 className="h-7 w-7 text-emerald-400" />
          <p className="mt-2 text-xs font-medium text-slate-300">
            No matching anomalies detected
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Residual load deviations and spreads are within bounds
          </p>
          {(severityFilter !== "ALL" || typeFilter !== "ALL") && (
            <button
              type="button"
              onClick={() => {
                setSeverityFilter("ALL");
                setTypeFilter("ALL");
              }}
              className="mt-3 rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="max-h-[680px] space-y-2.5 overflow-y-auto pr-1">
          {filteredAlerts.map((alert, idx) => {
            const meta = ALERT_META[alert.alert_type] || {
              label: alert.alert_type || "Grid Anomaly",
              icon: AlertTriangle,
              badgeClass: "bg-slate-800 text-slate-300 border-slate-700",
              accentBorder: "border-l-slate-500",
            };
            const Icon = meta.icon;
            const isCritical = alert.severity === "CRITICAL";
            const rowKey = `${alert.interval_start ?? "na"}-${alert.alert_type ?? "unk"}-${idx}`;
            const isExpanded = expandedKey === rowKey;

            const parsedDate = alert.interval_start
              ? new Date(alert.interval_start)
              : null;
            const intervalTime =
              parsedDate && !Number.isNaN(parsedDate.getTime())
                ? parsedDate.toLocaleString([], {
                    month: "short",
                    day: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Unknown interval";

            const relAge = formatRelativeAge(alert.interval_start);
            const spread = alert.price_spread_eur_mwh;

            return (
              <div
                key={rowKey}
                style={{ animationDelay: `${Math.min(idx * 25, 250)}ms` }}
                className={`feed-card-enter rounded-lg border border-l-4 p-3.5 transition ${
                  meta.accentBorder
                } ${
                  isCritical
                    ? "border-rose-500/40 bg-rose-950/20 hover:bg-rose-950/30"
                    : "border-slate-800 bg-slate-950/60 hover:border-slate-700"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedKey(isExpanded ? null : rowKey)}
                  className="w-full text-left"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
                    >
                      <Icon className="h-3 w-3" />
                      {meta.label}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wider ${
                          isCritical
                            ? "bg-rose-500/20 text-rose-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {alert.severity || "INFO"}
                      </span>
                      <ChevronDown
                        className={`h-3.5 w-3.5 text-slate-400 transition-transform ${
                          isExpanded ? "rotate-180" : ""
                        }`}
                      />
                    </div>
                  </div>

                  <p className="mt-2 text-xs leading-relaxed text-slate-200">
                    {alert.message}
                  </p>
                </button>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-2 text-[11px] text-slate-400">
                  <span>
                    {intervalTime}
                    {relAge ? ` · ${relAge}` : ""}
                  </span>

                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-slate-300">
                      z={formatSigned(alert.z_score, 2)}
                    </span>
                    <span>•</span>
                    <span
                      className={
                        typeof spread === "number" && spread >= 0
                          ? "text-rose-400"
                          : "text-emerald-400"
                      }
                    >
                      {formatSigned(spread, 1, " €/MWh")}
                    </span>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-2.5 rounded-md border border-slate-800/90 bg-slate-900/90 p-2.5 font-mono text-[11px] text-slate-300">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Type:</span>
                      <span>{alert.alert_type || "—"}</span>
                    </div>
                    <div className="mt-1 flex justify-between gap-2">
                      <span className="text-slate-500">Interval (ISO):</span>
                      <span className="truncate">{alert.interval_start || "—"}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}