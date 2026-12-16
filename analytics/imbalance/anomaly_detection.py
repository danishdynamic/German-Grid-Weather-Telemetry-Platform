from dataclasses import dataclass
from datetime import datetime, timezone
import numpy as np

@dataclass(frozen=True)
class DetectedAlert:
    detected_at: datetime
    interval_start: datetime
    alert_type: str
    severity: str
    net_imbalance_mwh: float
    price_spread_eur_mwh: float
    z_score: float
    message: str

def detect_interval_anomaly(
    interval_start: datetime,
    net_imbalance_mwh: float,
    price_spread_eur_mwh: float,
    imbalance_price_proxy: float,
    history_imbalances: list[float],
    z_threshold: float = 1.8,
) -> DetectedAlert | None:
    """Evaluate a 15-min interval against rolling historical imbalance distribution."""
    if len(history_imbalances) < 8:
        return None

    arr = np.array(history_imbalances, dtype=float)
    mean = float(np.mean(arr))
    std = float(np.std(arr))
    if std < 1e-6:
        return None

    z_score = round((net_imbalance_mwh - mean) / std, 2)
    now_utc = datetime.now(timezone.utc)

    # 1. Negative price alert when surplus pushes estimated settlement price < 0 EUR/MWh
    if imbalance_price_proxy < 0:
        return DetectedAlert(
            detected_at=now_utc,
            interval_start=interval_start,
            alert_type="NEGATIVE_PRICE_RISK",
            severity="CRITICAL" if imbalance_price_proxy < -20 else "WARNING",
            net_imbalance_mwh=round(net_imbalance_mwh, 2),
            price_spread_eur_mwh=price_spread_eur_mwh,
            z_score=z_score,
            message=(
                f"Oversupply pushed estimated imbalance price negative "
                f"({imbalance_price_proxy:.2f} EUR/MWh, net imbalance {net_imbalance_mwh:+.1f} MWh)."
            ),
        )

    # 2. Extreme statistical deviation (shortage or surplus spike)
    if abs(z_score) >= z_threshold:
        is_short = z_score > 0
        alert_type = "GRID_SHORT_SPIKE" if is_short else "GRID_SURPLUS_SPIKE"
        severity = "CRITICAL" if abs(z_score) >= 2.5 else "WARNING"
        direction = "shortage (upward price pressure)" if is_short else "surplus (downward price pressure)"

        return DetectedAlert(
            detected_at=now_utc,
            interval_start=interval_start,
            alert_type=alert_type,
            severity=severity,
            net_imbalance_mwh=round(net_imbalance_mwh, 2),
            price_spread_eur_mwh=price_spread_eur_mwh,
            z_score=z_score,
            message=(
                f"Grid {direction}: {net_imbalance_mwh:+.1f} MWh (z={z_score:+.2f}), "
                f"estimated spread {price_spread_eur_mwh:+.2f} EUR/MWh."
            ),
        )

    return None
