# Frontend Dashboard (`React` + `Vite` + `Tailwind CSS v4` + `Recharts`)

Real time visual interface for monitoring Germany/Luxembourg (`DE-LU`) 15 minute Day Ahead vs. Imbalance price spreads, residual load deviations, 100m hub wind speeds, and statistical anomaly alerts.

---

## Preview

![Frontend Dashboard Preview](../docs/images/full_stack.png)

---

## Folder Structure

```text
frontend/
└── src/
    ├── components/
    │   ├── AnomalyAlertsFeed.jsx  # Filterable CRITICAL/WARNING z-score alerts feed
    │   ├── GridWeatherChart.jsx   # Dual-axis SMARD load/renewables vs. 100m wind speed chart
    │   ├── KpiCards.jsx           # Live market, imbalance, weather & alert summary cards
    │   └── PriceSpreadChart.jsx   # Synchronized price comparison & spread bar charts
    ├── hooks/
    │   └── useDashboardData.js    # Auto-refreshing polling hook with window state
    ├── services/
    │   └── energyApi.js           # Typed fetch wrapper for FastAPI /api/v1/dashboard
    ├── App.jsx                    # Dashboard layout, time-window toggles (6H / 24H / 3D), alert banner
    └── main.jsx                   # React entrypoint
```
---

## Running Locally

From `german-energy-realtime-platform/frontend/`:

```powershell
npm install
npm run dev
```

Open `http://localhost:5173`. By default, the client connects to `http://localhost:8000/api/v1` (override via `VITE_API_URL` in `frontend/.env` if needed).
