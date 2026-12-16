-- Enable TimescaleDB extension
CREATE EXTENSION IF NOT EXISTS timescaledb;

-- 1. Raw SMARD 15-minute observations
CREATE TABLE IF NOT EXISTS raw_smard_metrics (
    event_time      TIMESTAMPTZ NOT NULL,
    filter_id       VARCHAR(16) NOT NULL,
    region          VARCHAR(16) NOT NULL,
    metric_type     VARCHAR(32) NOT NULL,
    value           DOUBLE PRECISION NOT NULL,
    unit            VARCHAR(16) NOT NULL,
    ingested_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (event_time, filter_id, region)
);

SELECT create_hypertable('raw_smard_metrics', 'event_time', if_not_exists => TRUE);
CREATE INDEX IF NOT EXISTS idx_raw_smard_metric_time ON raw_smard_metrics (metric_type, event_time DESC);

-- 2. Joined 15-minute grid & imbalance analytics table
CREATE TABLE IF NOT EXISTS grid_imbalance_15m (
    interval_start                TIMESTAMPTZ NOT NULL,
    region                        VARCHAR(16) NOT NULL DEFAULT 'DE-LU',
    day_ahead_price_eur_mwh       DOUBLE PRECISION,
    actual_load_mwh               DOUBLE PRECISION,
    forecast_load_mwh             DOUBLE PRECISION,
    wind_onshore_mwh              DOUBLE PRECISION,
    wind_offshore_mwh             DOUBLE PRECISION,
    solar_mwh                     DOUBLE PRECISION,
    renewables_forecast_mwh       DOUBLE PRECISION,
    actual_renewables_mwh         DOUBLE PRECISION,
    actual_residual_load_mwh      DOUBLE PRECISION,
    forecast_residual_load_mwh    DOUBLE PRECISION,
    net_imbalance_mwh             DOUBLE PRECISION,
    imbalance_price_proxy_eur_mwh DOUBLE PRECISION,
    price_spread_eur_mwh          DOUBLE PRECISION,
    updated_at                    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (interval_start, region)
);

SELECT create_hypertable('grid_imbalance_15m', 'interval_start', if_not_exists => TRUE);

-- 3. Anomaly detection alerts table
CREATE TABLE IF NOT EXISTS imbalance_alerts (
    id                   SERIAL,
    detected_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    interval_start       TIMESTAMPTZ NOT NULL,
    alert_type           VARCHAR(32) NOT NULL,
    severity             VARCHAR(16) NOT NULL,
    net_imbalance_mwh    DOUBLE PRECISION NOT NULL,
    price_spread_eur_mwh DOUBLE PRECISION NOT NULL,
    z_score              DOUBLE PRECISION NOT NULL,
    message              TEXT NOT NULL,
    PRIMARY KEY (interval_start, alert_type)
);

SELECT create_hypertable('imbalance_alerts', 'interval_start', if_not_exists => TRUE);

-- 4. Continuous Aggregate for fast hourly dashboard overview charts
CREATE MATERIALIZED VIEW IF NOT EXISTS hourly_imbalance_summary
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 hour', interval_start) AS bucket,
    region,
    AVG(day_ahead_price_eur_mwh)          AS avg_day_ahead_price,
    AVG(imbalance_price_proxy_eur_mwh)    AS avg_imbalance_proxy_price,
    AVG(price_spread_eur_mwh)             AS avg_price_spread,
    SUM(net_imbalance_mwh)                AS total_net_imbalance_mwh,
    MAX(ABS(net_imbalance_mwh))           AS peak_abs_imbalance_mwh
FROM grid_imbalance_15m
GROUP BY bucket, region
WITH NO DATA;

SELECT add_continuous_aggregate_policy('hourly_imbalance_summary',
    start_offset => INTERVAL '7 days',
    end_offset   => INTERVAL '15 minutes',
    schedule_interval => INTERVAL '15 minutes',
    if_not_exists => TRUE
);

-- 5. German Renewable Hub Weather (15-min intervals from Open-Meteo)
CREATE TABLE IF NOT EXISTS weather_metrics_15m (
    event_time                TIMESTAMPTZ NOT NULL,
    location_name             VARCHAR(32) NOT NULL DEFAULT 'DE_COMPOSITE',
    wind_speed_100m_ms        DOUBLE PRECISION,
    shortwave_radiation_wm2   DOUBLE PRECISION,
    temperature_2m_c          DOUBLE PRECISION,
    cloud_cover_pct           DOUBLE PRECISION,
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (event_time, location_name)
);

SELECT create_hypertable('weather_metrics_15m', 'event_time', if_not_exists => TRUE);
