# German Energy Real Time Imbalance & Price Intelligence Platform

An end to end real time data engineering and market analytics platform tracking **Germany/Luxembourg (`DE-LU`) 15 minute electricity market prices, physical residual load imbalances, and renewable hub weather** using **Apache Kafka, PySpark Structured Streaming, TimescaleDB, FastAPI, and React**.

## Architecture

```mermaid
flowchart LR
    subgraph Ingestion ["1. Ingestion & Streaming"]
        SMARD["SMARD API<br/>(15-min Market & Grid)"] --> Kafka["Apache Kafka (KRaft)<br/>Streaming Broker"]
        Kafka --> Spark["Spark Structured Streaming<br/>Micro batch Processing"]
        Meteo["Open-Meteo API<br/>(15-min DE Wind/Solar)"]
    end

    subgraph Storage ["2. Time Series Storage"]
        Spark -->|Write Stream| TSDB[("TimescaleDB<br/>PostgreSQL Hypertables")]
        Meteo -->|Direct Ingest| TSDB
    end

    subgraph Serving ["3. API & Visualization"]
        TSDB -->|Query| API["FastAPI<br/>Async REST API"]
        API -->|JSON / HTTP| UI["React + Tailwind + Recharts<br/>Live Dashboard (:5173)"]
    end

    classDef source fill:#1e293b,stroke:#38bdf8,stroke-width:2px,color:#f8fafc
    classDef process fill:#1e293b,stroke:#a855f7,stroke-width:2px,color:#f8fafc
    classDef db fill:#1e293b,stroke:#10b981,stroke-width:2px,color:#f8fafc
    classDef app fill:#1e293b,stroke:#f59e0b,stroke-width:2px,color:#f8fafc

    class SMARD,Meteo source
    class Kafka,Spark process
    class TSDB db
    class API,UI app
```


---

## Dashboard & Pipeline Preview

### Real Time Imbalance Price & Spread Intelligence (`http://localhost:5173`)
<p align="center">
  <img src="docs/images/Renewable.gif" alt="Dashboard Overview" width="100%" />
</p>

### Spark Structured Streaming & Docker Infrastructure
<p align="center">
  <img src="docs/images/spark_ingestion.png" alt="Spark Streaming & Docker" width="49%" />
  <img src="docs/images/docker_services.png" alt="Docker Services" width="49%" />
</p>



---

### Core Capabilities

* **15 Minute Market & Grid Ingestion:** Streams Day Ahead wholesale prices (`4169`), Actual & Forecast Total Load (`410` / `411`), Onshore & Offshore Wind (`4067` / `1225`), Solar Generation (`4068`), and Renewables Forecast (`122`) from Bundesnetzagentur SMARD.
* **Composite German Weather Telemetry:** Correlates physical grid deviations with 15 minute `100m` hub wind speed, solar irradiance (`W/m²`), cloud cover, and temperature across Northern Wind (Hamburg) and Southern Solar (Munich) hubs via Open Meteo.
* **Spark Structured Streaming & TimescaleDB:** Idempotent micro batch ingestion into TimescaleDB hypertables (`raw_smard_metrics`, `grid_imbalance_15m`, `weather_metrics_15m`, `imbalance_alerts`) with hourly continuous aggregates.
* **Imbalance Price Proxy & Anomaly Detection:** Models non linear scarcity/surplus price spreads (`€/MWh`) and triggers rolling z score spike alerts and negative settlement risk flags.

---

## Quantitative Analytics & Anomaly Engine

Inside [`analytics/imbalance/`](analytics/README.md), a Python/NumPy modeling engine converts 15 minute physical grid deviations into actionable market signals:
* **Non-Linear Scarcity Pricing (`price_spread.py`):** Estimates 15 minute imbalance settlement spreads (`€/MWh`) over the Day Ahead benchmark using linear + quadratic merit-order curves and thermal scarcity multipliers (`SHORT_SCARCITY`, `BALANCED`, `LONG_SURPLUS`).
* **Rolling Z-Score Anomaly Detection (`anomaly_detection.py`):** Evaluates each interval against a rolling 8 hour window (`32` intervals) to trigger `WARNING` (`|z| ≥ 1.8`) and `CRITICAL` (`|z| ≥ 2.5`) alerts for grid shortages, renewable surpluses, and negative settlement price risks.

### Grid Load, Wind Hub Correlation & Anomaly Alerts
![Weather Correlation & Alerts](docs/images/grid_anomaly.png)


---

## Project Structure

```text
german-energy-realtime-platform/
├── analytics/imbalance/     # Scarcity price spread model, z score anomaly detection, DB enrichment
├── backend/app/             # FastAPI REST endpoints, Pydantic schemas, TimescaleDB session
├── database/
│   ├── init/01_init.sql     # TimescaleDB hypertables & continuous aggregates
│   └── queries/dashboard.sql# Analytical dashboard queries
├── docker/docker-compose.yml# TimescaleDB, Kafka (KRaft), Spark Master & Worker
├── frontend/src/            # React + Tailwind v4 + Recharts real time dashboard
├── ingestion/
│   ├── clients/             # SMARD & Open Meteo API clients
│   ├── producers/           # Kafka & TimescaleDB ingestion producers
│   └── utils/normalizer.py  # UTC timestamp normalization & Pydantic validation
├── scripts/                 # Live ingestion orchestrator & PowerShell startup script
├── streaming/
│   ├── schemas/events.py    # Unified Kafka event contracts
│   └── spark_jobs/          # PySpark Structured Streaming pipeline
└── tests/                   # Offline pytest unit suite
```

---

## Quickstart (Windows / Docker Desktop)

1. **Create a virtual environment and install dependencies via `uv`:**
   ```powershell
   uv venv
   .venv\Scripts\activate
   uv pip install -r requirements-dev.txt
   ```
   *(If `uv` is not installed yet, install it on Windows via `powershell -ExecutionPolicy ByPass -c "irm https://astral.sh | iex"`.)*

2. **Configure environment variables:**
   ```powershell
   Copy-Item .env.example .env
   ```
   *(Ensure `POSTGRES_PORT=5433` and `POSTGRES_DB=german_energy` match your Docker Compose port mapping.)*

3. **Start Docker infrastructure (TimescaleDB, KRaft Kafka, Spark):**
   ```powershell
   docker compose --env-file .env -f docker/docker-compose.yml up -d
   ```

4. **Run backfill, analytics, and FastAPI backend:**
   ```powershell
   python -m ingestion.producers.smard_producer --mode backfill --blocks 1
   python -m ingestion.producers.weather_producer
   python -m analytics.imbalance.imbalance_metrics
   uvicorn backend.app.main:app --port 8000
   ```

5. **Launch React frontend (in a second terminal):**
   ```powershell
   cd frontend
   npm install
   npm run dev
   ```
   Open **`http://localhost:5173`** in your browser.


---

## Testing

Run the offline unit test suite (normalizer deduplication, scarcity price spread model, and z score anomaly detection):
```powershell
pytest -v
```

![Tests results](docs/images/tests.png)

---

## Data Sources & Attribution

This project uses open energy market and meteorological datasets licensed under **Creative Commons Attribution 4.0 International (CC BY 4.0)**:

| Source | Datasets & Resolution | Temporal Coverage & Window | License & Required Attribution |
| :--- | :--- | :--- | :--- |
| **Bundesnetzagentur \| SMARD.de** | 15 minute `DE-LU` Day Ahead prices (`4169`), Actual/Forecast Load (`410`/`411`), Onshore/Offshore Wind (`4067`/`1225`), Solar (`4068`), and Generation Forecast (`122`) | **Active Weekly Block:** Dec 14, 2026 – Dec 16, 2026 (`288` Day Ahead & forecast intervals; `214` settled actual intervals up to latest ~1h grid publication lag). Supports rolling live polling (`--mode live`) and multi week historical backfills (`--blocks N`). | Data source: **Bundesnetzagentur \| SMARD.de** ([smard.de](https://smard.de)), licensed under [CC BY 4.0](https://creativecommons.org). |
| **Open Meteo.com** | 15 minute German composite hub weather (`wind_speed_100m`, `shortwave_radiation`, `temperature_2m`, `cloud_cover`) across Hamburg (Wind) & Munich (Solar) | **Rolling 4-Day Window:** Dec 13, 2026 – Dec 17, 2026 (`384` intervals via `past_days=3` + `forecast_days=1`), continuously synced every 5 minutes in live mode. | Weather data by **Open-Meteo.com** ([open-meteo.com](https://open-meteo.com)), licensed under [CC BY 4.0](https://creativecommons.org). |


---

## Real Time Latency & Market Cadence

When running via `scripts/start_platform.ps1`, the entire pipeline executes continuously with **sub 15 second internal processing latency**:

* **Ingestion Poller (`run_live_ingestion.py`):** Polls SMARD and Open Meteo every **5 minutes** (`300s`), deduplicating previously seen event keys before publishing new records to Kafka.
* **Stream Processing & Analytics (`smard_stream.py`):** Spark Structured Streaming triggers every **10 seconds**, pivoting raw events into TimescaleDB hypertables and automatically running the scarcity spread & z score anomaly engine on every micro batch.
* **Dashboard UI (`useDashboardData.js`):** Automatically refreshes every **60 seconds** via FastAPI (`< 50ms` query response from TimescaleDB).

> **Operational Caveat (Upstream Market Clock):** While internal ingestion to dashboard latency is under 15 seconds, upstream German physical grid actuals (`SMARD.de`) are published on a **15 minute settlement clock** with an approximate **45 to 60 minute operational publication lag**. As a result, new 15 minute bars appear on the dashboard every 15 minutes as Bundesnetzagentur releases newly settled intervals.

---


## Documentation & License

* **Project Documentation:** • [Backend](backend/README.md) | [Frontend](frontend/README.md) 
* **Component Guides:** [Docker Setup](docker/README.md) | [Backend API](backend/README.md) | [Frontend Dashboard](frontend/README.md) |  [Analytics Engine](analytics/README.md) 

* **License:** This project is licensed under the [MIT License](LICENSE).
