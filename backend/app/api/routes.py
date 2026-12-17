from fastapi import APIRouter, Depends, Query
import psycopg
from backend.app.db.session import get_db_connection
from backend.app.schemas.energy import AlertItem, DashboardPayload, KpiSummaryResponse, TimeSeriesPoint

router = APIRouter(prefix="/api/v1", tags=["energy"])

@router.get("/health")
def health_check():
    return {"status": "ok", "service": "german-energy-realtime-platform"}

@router.get("/dashboard", response_model=DashboardPayload)
def get_dashboard_data(
    limit: int = Query(default=96, ge=12, le=672, description="Number of 15-min intervals (96 = 24h)"),
    conn: psycopg.Connection = Depends(get_db_connection),
):
    with conn.cursor() as cur:
        # 1. Latest enriched interval joined with German composite weather
        cur.execute(
            """
            SELECT
                g.interval_start,
                g.region,
                g.day_ahead_price_eur_mwh,
                g.imbalance_price_proxy_eur_mwh,
                g.price_spread_eur_mwh,
                g.net_imbalance_mwh,
                g.actual_load_mwh,
                g.forecast_load_mwh,
                g.actual_renewables_mwh,
                g.renewables_forecast_mwh,
                w.wind_speed_100m_ms,
                w.shortwave_radiation_wm2,
                w.temperature_2m_c
            FROM grid_imbalance_15m g
            LEFT JOIN weather_metrics_15m w
                ON g.interval_start = w.event_time
               AND w.location_name = 'DE_COMPOSITE'
            WHERE g.net_imbalance_mwh IS NOT NULL
              AND g.price_spread_eur_mwh IS NOT NULL
            ORDER BY g.interval_start DESC
            LIMIT 1;
            """
        )
        latest_row = cur.fetchone()

        # 2. Count active alerts
        cur.execute("SELECT COUNT(*) AS cnt FROM imbalance_alerts;")
        alert_count = cur.fetchone()["cnt"]

        summary = None
        if latest_row:
            summary = KpiSummaryResponse(**latest_row, active_alerts_24h=alert_count)

        # 3. Chronological 15-min series joined with weather
        cur.execute(
            """
            SELECT
                g.interval_start,
                g.day_ahead_price_eur_mwh,
                g.imbalance_price_proxy_eur_mwh,
                g.price_spread_eur_mwh,
                g.actual_load_mwh,
                g.forecast_load_mwh,
                g.actual_renewables_mwh,
                g.renewables_forecast_mwh,
                g.net_imbalance_mwh,
                w.wind_speed_100m_ms,
                w.shortwave_radiation_wm2,
                w.temperature_2m_c
            FROM grid_imbalance_15m g
            LEFT JOIN weather_metrics_15m w
                ON g.interval_start = w.event_time
               AND w.location_name = 'DE_COMPOSITE'
            WHERE g.net_imbalance_mwh IS NOT NULL
              AND g.price_spread_eur_mwh IS NOT NULL
            ORDER BY g.interval_start DESC
            LIMIT %s;
            """,
            (limit,),
        )
        rows = cur.fetchall()
        series = [TimeSeriesPoint(**r) for r in reversed(rows)]

        # 4. Recent anomaly alerts
        cur.execute(
            """
            SELECT
                detected_at,
                interval_start,
                alert_type,
                severity,
                net_imbalance_mwh,
                price_spread_eur_mwh,
                z_score,
                message
            FROM imbalance_alerts
            ORDER BY interval_start DESC
            LIMIT 25;
            """
        )
        alerts = [AlertItem(**r) for r in cur.fetchall()]

    return DashboardPayload(summary=summary, series=series, alerts=alerts)
