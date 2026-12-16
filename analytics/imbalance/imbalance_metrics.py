import os
import psycopg
from dotenv import load_dotenv

from analytics.imbalance.anomaly_detection import detect_interval_anomaly
from analytics.imbalance.price_spread import estimate_imbalance_price

load_dotenv()

def get_db_conn_str(internal: bool = False) -> str:
    host = (
        os.getenv("POSTGRES_INTERNAL_HOST", "timescaledb")
        if internal
        else os.getenv("POSTGRES_HOST", "localhost")
    )
    port = "5432" if internal else os.getenv("POSTGRES_PORT", "5433")
    dbname = os.getenv("POSTGRES_DB", "german_energy")
    user = os.getenv("POSTGRES_USER", "energy_user")
    password = os.getenv("POSTGRES_PASSWORD", "energy_pass")
    return f"host={host} port={port} dbname={dbname} user={user} password={password}"

def enrich_imbalance_analytics(conn_str: str | None = None, window_size: int = 32) -> tuple[int, int]:
    """
    Compute imbalance price proxies, price spreads, and rolling z-score alerts
    for all intervals in grid_imbalance_15m that have both Day-Ahead price and net imbalance.
    Returns (updated_intervals_count, alerts_upserted_count).
    """
    dsn = conn_str or get_db_conn_str(internal=False)
    updated_count = 0
    alert_count = 0

    with psycopg.connect(dsn) as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    interval_start,
                    region,
                    day_ahead_price_eur_mwh,
                    actual_residual_load_mwh,
                    net_imbalance_mwh
                FROM grid_imbalance_15m
                WHERE day_ahead_price_eur_mwh IS NOT NULL
                  AND net_imbalance_mwh IS NOT NULL
                ORDER BY interval_start ASC;
                """
            )
            rows = cur.fetchall()

            if not rows:
                return 0, 0

            price_updates = []
            alert_rows = []
            history: list[float] = []

            for interval_start, region, da_price, actual_res_load, net_imb in rows:
                est = estimate_imbalance_price(
                    day_ahead_price=float(da_price),
                    net_imbalance_mwh=float(net_imb),
                    actual_residual_load_mwh=float(actual_res_load) if actual_res_load is not None else None,
                )
                price_updates.append(
                    (
                        est.imbalance_price_proxy_eur_mwh,
                        est.price_spread_eur_mwh,
                        interval_start,
                        region,
                    )
                )

                alert = detect_interval_anomaly(
                    interval_start=interval_start,
                    net_imbalance_mwh=float(net_imb),
                    price_spread_eur_mwh=est.price_spread_eur_mwh,
                    imbalance_price_proxy=est.imbalance_price_proxy_eur_mwh,
                    history_imbalances=history[-window_size:],
                )
                if alert is not None:
                    alert_rows.append(
                        (
                            alert.detected_at,
                            alert.interval_start,
                            alert.alert_type,
                            alert.severity,
                            alert.net_imbalance_mwh,
                            alert.price_spread_eur_mwh,
                            alert.z_score,
                            alert.message,
                        )
                    )

                history.append(float(net_imb))

            cur.executemany(
                """
                UPDATE grid_imbalance_15m
                SET imbalance_price_proxy_eur_mwh = %s,
                    price_spread_eur_mwh = %s,
                    updated_at = NOW()
                WHERE interval_start = %s AND region = %s;
                """,
                price_updates,
            )
            updated_count = len(price_updates)

            if alert_rows:
                cur.executemany(
                    """
                    INSERT INTO imbalance_alerts (
                        detected_at, interval_start, alert_type, severity,
                        net_imbalance_mwh, price_spread_eur_mwh, z_score, message
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
                    ON CONFLICT (interval_start, alert_type)
                    DO UPDATE SET
                        detected_at          = EXCLUDED.detected_at,
                        severity             = EXCLUDED.severity,
                        net_imbalance_mwh    = EXCLUDED.net_imbalance_mwh,
                        price_spread_eur_mwh = EXCLUDED.price_spread_eur_mwh,
                        z_score              = EXCLUDED.z_score,
                        message              = EXCLUDED.message;
                    """,
                    alert_rows,
                )
                alert_count = len(alert_rows)

        conn.commit()

    return updated_count, alert_count

if __name__ == "__main__":
    updated, alerts = enrich_imbalance_analytics(conn_str=get_db_conn_str(internal=False))
    print(f"[ANALYTICS COMPLETE] Enriched {updated} intervals | Upserted {alerts} anomaly alerts.")
