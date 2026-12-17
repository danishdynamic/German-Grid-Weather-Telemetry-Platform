# Backend API (`FastAPI` + `TimescaleDB`)

REST API serving joined 15 minute German (`DE-LU`) electricity market prices, physical grid imbalance metrics, Open Meteo composite weather telemetry, and z score anomaly alerts from TimescaleDB.

---

## Api Endpoints Documentation Preview

![FastAPI OpenAPI Docs](/docs/images/api_docs.png)

---

## Folder Structure

```text
backend/
└── app/
    ├── api/
    │   └── routes.py     # /api/v1/health & /api/v1/dashboard endpoints
    ├── db/
    │   └── session.py    # psycopg3 connection factory & DSN builder
    ├── schemas/
    │   └── energy.py     # Pydantic v2 response models
    └── main.py           # FastAPI app initialization & CORS configuration
```

---

## Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/v1/health` | Service health check |
| `GET` | `/api/v1/dashboard?limit=96` | Returns latest KPI summary, chronological 15-min series (`limit` between `12` and `672`), and top 25 anomaly alerts |

---

## Running Locally

From the project root (`german-energy-realtime-platform/`):

```powershell
.venv\Scripts\activate
uvicorn backend.app.main:app --reload --port 8000
```

Interactive OpenAPI docs are available at `http://localhost:8000/docs`.
