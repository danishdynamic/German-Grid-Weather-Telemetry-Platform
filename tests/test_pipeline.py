from datetime import datetime, timezone
from analytics.imbalance.anomaly_detection import detect_interval_anomaly
from analytics.imbalance.price_spread import estimate_imbalance_price
from ingestion.clients.smard import SmardSeriesConfig
from ingestion.utils.normalizer import normalize_smard_points

def test_normalize_smard_points_deduplicates_and_parses_utc():
    cfg = SmardSeriesConfig("day_ahead_price", "4169", "DE-LU", "EUR/MWh")
    raw = [
        (1765843200000, 124.8),
        (1765843200000, 124.8),
        (1765844100000, 119.5),
    ]
    events = normalize_smard_points(cfg, raw)
    assert len(events) == 2
    assert events[0].event_time == datetime(2025, 12, 16, 0, 0, tzinfo=timezone.utc)
    assert events[0].value == 124.8
    assert events[1].value == 119.5

def test_estimate_imbalance_price_short_vs_long():
    short_est = estimate_imbalance_price(day_ahead_price=100.0, net_imbalance_mwh=8500.0)
    assert short_est.market_regime == "SHORT_SCARCITY"
    assert short_est.price_spread_eur_mwh > 0
    assert short_est.imbalance_price_proxy_eur_mwh > 100.0

    long_est = estimate_imbalance_price(day_ahead_price=100.0, net_imbalance_mwh=5500.0)
    assert long_est.market_regime == "LONG_SURPLUS"
    assert long_est.price_spread_eur_mwh < 0
    assert long_est.imbalance_price_proxy_eur_mwh < 100.0

def test_detect_interval_anomaly_triggers_spike():
    history = [7000.0, 7020.0, 6980.0, 7010.0, 6990.0, 7005.0, 6995.0, 7000.0]
    alert = detect_interval_anomaly(
        interval_start=datetime(2026, 12, 16, 4, 15, tzinfo=timezone.utc),
        net_imbalance_mwh=7800.0,
        price_spread_eur_mwh=145.0,
        imbalance_price_proxy=268.0,
        history_imbalances=history,
    )
    assert alert is not None
    assert alert.alert_type == "GRID_SHORT_SPIKE"
    assert alert.severity == "CRITICAL"
    assert alert.z_score > 2.5
