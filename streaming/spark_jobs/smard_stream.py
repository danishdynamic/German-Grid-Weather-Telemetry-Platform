import os
import psycopg
from pyspark.sql import SparkSession
from pyspark.sql import functions as F
from pyspark.sql.types import DoubleType, StringType, StructField, StructType, TimestampType
import sys
sys.path.insert(0, "/opt/spark/work-dir")
from analytics.imbalance.imbalance_metrics import enrich_imbalance_analytics


KAFKA_INTERNAL_SERVERS = os.getenv("KAFKA_INTERNAL_SERVERS", "kafka:29092")
RAW_TOPIC = "smard-raw-metrics"
CHECKPOINT_DIR = "/opt/spark/work-dir/streaming/checkpoints/smard_stream"

DB_CONN_STR = (
    f"host={os.getenv('POSTGRES_INTERNAL_HOST', 'timescaledb')} "
    f"port=5432 "
    f"dbname={os.getenv('POSTGRES_DB', 'german_energy')} "
    f"user={os.getenv('POSTGRES_USER', 'energy_user')} "
    f"password={os.getenv('POSTGRES_PASSWORD', 'energy_pass')}"
)

RAW_EVENT_SCHEMA = StructType([
    StructField("event_time", TimestampType(), False),
    StructField("filter_id", StringType(), False),
    StructField("region", StringType(), False),
    StructField("metric_type", StringType(), False),
    StructField("value", DoubleType(), False),
    StructField("unit", StringType(), False),
    StructField("ingested_at", TimestampType(), False),
])

METRIC_TYPES = [
    "day_ahead_price",
    "actual_load",
    "forecast_load",
    "wind_onshore_actual",
    "wind_offshore_actual",
    "solar_actual",
    "renewables_forecast",
]


def upsert_microbatch(batch_df, batch_id: int):
    """Upsert raw SMARD points and compute 15-minute joined imbalance snapshots."""
    if batch_df.isEmpty():
        return

    raw_rows = [
        (
            r.event_time,
            r.filter_id,
            r.region,
            r.metric_type,
            float(r.value),
            r.unit,
            r.ingested_at,
        )
        for r in batch_df.collect()
    ]

    with psycopg.connect(DB_CONN_STR) as conn:
        with conn.cursor() as cur:
            # 1. Upsert raw observations (idempotent on event_time, filter_id, region)
            cur.executemany(
                """
                INSERT INTO raw_smard_metrics
                    (event_time, filter_id, region, metric_type, value, unit, ingested_at)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON CONFLICT (event_time, filter_id, region)
                DO UPDATE SET
                    value = EXCLUDED.value,
                    ingested_at = EXCLUDED.ingested_at;
                """,
                raw_rows,
            )

            # 2. Pivot & join all 7 metrics in TimescaleDB for affected timestamps
            affected_times = list({r[0] for r in raw_rows})
            cur.execute(
                """
                WITH pivoted AS (
                    SELECT
                        event_time AS interval_start,
                        MAX(CASE WHEN metric_type = 'day_ahead_price' THEN value END)      AS day_ahead_price,
                        MAX(CASE WHEN metric_type = 'actual_load' THEN value END)          AS actual_load,
                        MAX(CASE WHEN metric_type = 'forecast_load' THEN value END)        AS forecast_load,
                        MAX(CASE WHEN metric_type = 'wind_onshore_actual' THEN value END)  AS wind_onshore,
                        MAX(CASE WHEN metric_type = 'wind_offshore_actual' THEN value END) AS wind_offshore,
                        MAX(CASE WHEN metric_type = 'solar_actual' THEN value END)         AS solar,
                        MAX(CASE WHEN metric_type = 'renewables_forecast' THEN value END)  AS renewables_forecast
                    FROM raw_smard_metrics
                    WHERE event_time = ANY(%s)
                    GROUP BY event_time
                ),
                derived AS (
                    SELECT
                        interval_start,
                        day_ahead_price,
                        actual_load,
                        forecast_load,
                        wind_onshore,
                        wind_offshore,
                        solar,
                        renewables_forecast,
                        (COALESCE(wind_onshore, 0) + COALESCE(wind_offshore, 0) + COALESCE(solar, 0)) AS actual_renewables,
                        CASE
                            WHEN actual_load IS NOT NULL AND wind_onshore IS NOT NULL
                            THEN actual_load - (COALESCE(wind_onshore, 0) + COALESCE(wind_offshore, 0) + COALESCE(solar, 0))
                        END AS actual_residual_load,
                        CASE
                            WHEN forecast_load IS NOT NULL AND renewables_forecast IS NOT NULL
                            THEN forecast_load - renewables_forecast
                        END AS forecast_residual_load
                    FROM pivoted
                )
                INSERT INTO grid_imbalance_15m (
                    interval_start, region, day_ahead_price_eur_mwh, actual_load_mwh,
                    forecast_load_mwh, wind_onshore_mwh, wind_offshore_mwh, solar_mwh,
                    renewables_forecast_mwh, actual_renewables_mwh, actual_residual_load_mwh,
                    forecast_residual_load_mwh, net_imbalance_mwh, updated_at
                )
                SELECT
                    interval_start, 'DE-LU', day_ahead_price, actual_load,
                    forecast_load, wind_onshore, wind_offshore, solar,
                    renewables_forecast, actual_renewables, actual_residual_load,
                    forecast_residual_load,
                    (actual_residual_load - forecast_residual_load) AS net_imbalance_mwh,
                    NOW()
                FROM derived
                ON CONFLICT (interval_start, region)
                DO UPDATE SET
                    day_ahead_price_eur_mwh    = EXCLUDED.day_ahead_price_eur_mwh,
                    actual_load_mwh            = EXCLUDED.actual_load_mwh,
                    forecast_load_mwh          = EXCLUDED.forecast_load_mwh,
                    wind_onshore_mwh           = EXCLUDED.wind_onshore_mwh,
                    wind_offshore_mwh          = EXCLUDED.wind_offshore_mwh,
                    solar_mwh                  = EXCLUDED.solar_mwh,
                    renewables_forecast_mwh    = EXCLUDED.renewables_forecast_mwh,
                    actual_renewables_mwh      = EXCLUDED.actual_renewables_mwh,
                    actual_residual_load_mwh   = EXCLUDED.actual_residual_load_mwh,
                    forecast_residual_load_mwh = EXCLUDED.forecast_residual_load_mwh,
                    net_imbalance_mwh          = EXCLUDED.net_imbalance_mwh,
                    updated_at                 = NOW();
                """,
                (affected_times,),
            )
        conn.commit()
        updated, alerts = enrich_imbalance_analytics(conn_str=DB_CONN_STR)

    print(f"[Batch {batch_id}] Upserted {len(raw_rows)} raw events | Enriched {updated} intervals, {alerts} alerts.")
    print(f"[Batch {batch_id}] Upserted {len(raw_rows)} raw events across {len(affected_times)} intervals.")


def main():
    spark = (
        SparkSession.builder
        .appName("SmardGridImbalanceStreaming")
        .master("spark://spark-master:7077")
        .config("spark.sql.shuffle.partitions", "2")
        .config("spark.cores.max", "2")
        .config("spark.executor.memory", "1g")
        .getOrCreate()
    )
    spark.sparkContext.setLogLevel("WARN")

    kafka_df = (
        spark.readStream
        .format("kafka")
        .option("kafka.bootstrap.servers", KAFKA_INTERNAL_SERVERS)
        .option("subscribe", RAW_TOPIC)
        .option("startingOffsets", "earliest")
        .load()
    )

    parsed_df = (
        kafka_df
        .select(F.from_json(F.col("value").cast("string"), RAW_EVENT_SCHEMA).alias("data"))
        .select("data.*")
        .filter(F.col("event_time").isNotNull())
    )

    query = (
        parsed_df.writeStream
        .foreachBatch(upsert_microbatch)
        .option("checkpointLocation", CHECKPOINT_DIR)
        .trigger(processingTime="10 seconds")
        .start()
    )

    query.awaitTermination()


if __name__ == "__main__":
    main()
