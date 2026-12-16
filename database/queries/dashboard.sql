-- 1. Latest KPI summary snapshot
SELECT
    interval_start,
    day_ahead_price_eur_mwh,
    imbalance_price_proxy_eur_mwh,
    price_spread_eur_mwh,
    net_imbalance_mwh,
    actual_load_mwh,
    actual_renewables_mwh
FROM grid_imbalance_15m
WHERE net_imbalance_mwh IS NOT NULL
ORDER BY interval_start DESC
LIMIT 1;

-- 2. Recent 15-minute time-series (last 96 intervals = 24 hours)
SELECT
    interval_start,
    day_ahead_price_eur_mwh,
    imbalance_price_proxy_eur_mwh,
    price_spread_eur_mwh,
    actual_load_mwh,
    forecast_load_mwh,
    actual_renewables_mwh,
    renewables_forecast_mwh,
    net_imbalance_mwh
FROM grid_imbalance_15m
WHERE net_imbalance_mwh IS NOT NULL
ORDER BY interval_start DESC
LIMIT 96;

-- 3. Recent anomaly alerts feed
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
