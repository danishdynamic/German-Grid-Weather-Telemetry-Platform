import { useState } from "react";
import { AlertOctagon, RefreshCw, Zap } from "lucide-react";
import KpiCards from "./components/KpiCards";
import { useDashboardData } from "./hooks/useDashboardData";
import PriceSpreadChart from "./components/PriceSpreadChart";
import GridWeatherChart from "./components/GridWeatherChart";
import AnomalyAlertsFeed from "./components/AnomalyAlertsFeed";

export default function App() {
  const [limit, setLimit] = useState(96); // 96 = 24h, 288 = 3d
  const { data, loading, error, lastUpdated, refresh } = useDashboardData(limit, 60000);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-slate-900/60 px-6 py-4 backdrop-blur">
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
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 p-4 text-sm text-rose-200">
            Connection error: {error}. Make sure FastAPI is running on port 8000.
          </div>
        )}

        {loading && !data ? (
          <div className="py-20 text-center text-sm text-slate-400">
            Loading live SMARD & Open-Meteo telemetry...
          </div>
        ) : (
          <>
            {data?.alerts?.[0]?.severity === "CRITICAL" && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-xs text-rose-200">
                <div className="flex items-center gap-2.5">
                  <AlertOctagon className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    <strong className="font-semibold text-rose-100">Latest Critical Trigger:</strong>{" "}
                    {data.alerts[0].message}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[11px] text-rose-300">
                  {new Date(data.alerts[0].interval_start).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
            )}

            <KpiCards summary={data?.summary} />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <div className="space-y-6 lg:col-span-2">
                <PriceSpreadChart series={data?.series} />
                <GridWeatherChart series={data?.series} />
              </div>

              <div>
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