import { useEffect, useState } from "react";
import { AlertOctagon, RefreshCw, X, Zap } from "lucide-react";
import KpiCards from "./components/KpiCards";
import { useDashboardData } from "./hooks/useDashboardData";
import PriceSpreadChart from "./components/PriceSpreadChart";
import GridWeatherChart from "./components/GridWeatherChart";
import AnomalyAlertsFeed from "./components/AnomalyAlertsFeed";

export default function App() {
  const [limit, setLimit] = useState(96); // 96 = 24h, 288 = 3d
  const { data, loading, error, lastUpdated, refresh } = useDashboardData(limit, 60000);
  const [dismissedAlertId, setDismissedAlertId] = useState(null);

  const latestAlert = data?.alerts?.[0];
  const alertKey = latestAlert
    ? `${latestAlert.interval_start}-${latestAlert.message}`
    : null;

  // Reset dismissal when a brand-new alert arrives
  useEffect(() => {
    if (alertKey && alertKey !== dismissedAlertId) {
      setDismissedAlertId(null);
    }
  }, [alertKey, dismissedAlertId]);

  const showCriticalBanner =
    latestAlert?.severity === "CRITICAL" && dismissedAlertId !== alertKey;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <style>{`
        @keyframes alertSlideDown {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .alert-enter {
          animation: alertSlideDown 260ms cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>

      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-900/80 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400">
              <Zap className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                German Energy Real-Time Imbalance Platform
              </h1>
              <p className="text-xs text-slate-400">
                DE-LU 15-Min Market Prices, Residual Load & Open-Meteo Hub Weather
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Time Window Selector */}
            <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-1 text-xs">
              {[
                { label: "6H", val: 24 },
                { label: "24H", val: 96 },
                { label: "3D", val: 288 },
              ].map((opt) => (
                <button
                  key={opt.val}
                  onClick={() => setLimit(opt.val)}
                  className={`rounded-md px-3 py-1 font-medium transition ${
                    limit === opt.val
                      ? "bg-blue-600 text-white"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              onClick={refresh}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700 active:scale-[0.98]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        {error && (
          <div className="alert-enter rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
            Connection error: {error}. Make sure FastAPI is running on port 8000.
          </div>
        )}

        {loading && !data ? (
          <div className="py-20 text-center text-sm text-slate-400">
            <span className="inline-block animate-pulse">
              Loading live SMARD & Open-Meteo telemetry...
            </span>
          </div>
        ) : (
          <>
            {showCriticalBanner && (
              <div
                key={alertKey}
                role="alert"
                className="alert-enter sticky top-20 z-20 flex items-center justify-between gap-3 rounded-xl border border-rose-500/50 bg-rose-950/90 px-4 py-3 text-xs text-rose-100 shadow-lg shadow-rose-950/50 backdrop-blur"
              >
                <div className="flex items-center gap-2.5">
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
                    <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500" />
                  </span>
                  <AlertOctagon className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    <strong className="font-semibold text-white">Latest Critical Trigger:</strong>{" "}
                    {latestAlert.message}
                  </span>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono text-[11px] text-rose-300">
                    {new Date(latestAlert.interval_start).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDismissedAlertId(alertKey)}
                    aria-label="Dismiss critical alert"
                    className="rounded-md p-1 text-rose-300 transition hover:bg-rose-900/60 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            <KpiCards summary={data?.summary} />

            <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                <PriceSpreadChart series={data?.series} />
                <GridWeatherChart series={data?.series} />
              </div>

              <div className="lg:sticky lg:top-20">
                <AnomalyAlertsFeed alerts={data?.alerts} />
              </div>
            </div>
          </>
        )}

        {lastUpdated && (
          <footer className="text-right text-xs text-slate-500">
            Last synced: {lastUpdated.toLocaleTimeString()} • Data: Bundesnetzagentur | SMARD.de & Open-Meteo (CC BY 4.0)
          </footer>
        )}
      </main>
    </div>
  );
}