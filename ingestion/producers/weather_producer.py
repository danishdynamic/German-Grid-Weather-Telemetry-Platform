import os
import psycopg
from dotenv import load_dotenv
from ingestion.clients.open_meteo import OpenMeteoClient

load_dotenv()

def get_dsn() -> str:
    return (
        f"host={os.getenv('POSTGRES_HOST', 'localhost')} "
        f"port={os.getenv('POSTGRES_PORT', '5433')} "
        f"dbname={os.getenv('POSTGRES_DB', 'german_energy')} "
        f"user={os.getenv('POSTGRES_USER', 'energy_user')} "
        f"password={os.getenv('POSTGRES_PASSWORD', 'energy_pass')}"
    )

def sync_weather_to_db(past_days: int = 3) -> int:
    client = OpenMeteoClient()
    points = client.fetch_minutely_15(past_days=past_days, forecast_days=1)

    rows = [
        (
            p.event_time,
            p.location_name,
            p.wind_speed_100m_ms,
            p.shortwave_radiation_wm2,
            p.temperature_2m_c,
            p.cloud_cover_pct,
        )
        for p in points
    ]

    with psycopg.connect(get_dsn()) as conn:
        with conn.cursor() as cur:
            cur.executemany(
                """
                INSERT INTO weather_metrics_15m (
                    event_time, location_name, wind_speed_100m_ms,
                    shortwave_radiation_wm2, temperature_2m_c, cloud_cover_pct, updated_at
                )
                VALUES (%s, %s, %s, %s, %s, %s, NOW())
                ON CONFLICT (event_time, location_name)
                DO UPDATE SET
                    wind_speed_100m_ms      = EXCLUDED.wind_speed_100m_ms,
                    shortwave_radiation_wm2 = EXCLUDED.shortwave_radiation_wm2,
                    temperature_2m_c        = EXCLUDED.temperature_2m_c,
                    cloud_cover_pct         = EXCLUDED.cloud_cover_pct,
                    updated_at              = NOW();
                """,
                rows,
            )
        conn.commit()

    return len(rows)

if __name__ == "__main__":
    count = sync_weather_to_db(past_days=3)
    print(f"[WEATHER SYNC COMPLETE] Upserted {count} 15-minute German weather intervals.")
