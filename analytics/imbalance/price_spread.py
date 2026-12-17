import math
from dataclasses import dataclass

@dataclass(frozen=True)
class SpreadEstimate:
    imbalance_price_proxy_eur_mwh: float
    price_spread_eur_mwh: float
    market_regime: str  # "SHORT_SCARCITY" | "BALANCED" | "LONG_SURPLUS"

# Baseline offset between SMARD total generation forecast (122) and VRE-only actuals (4067+1225+4068)
BASELINE_OFFSET_MWH = 7000.0

def estimate_imbalance_price(
    day_ahead_price: float,
    net_imbalance_mwh: float,
    actual_residual_load_mwh: float | None = None,
) -> SpreadEstimate:
    """
    Estimate realistic German 15-min imbalance settlement price proxy (EUR/MWh)
    from Day-Ahead price and centered residual load deviation.
    """
    centered_imbalance_mwh = net_imbalance_mwh - BASELINE_OFFSET_MWH
    # Convert 15-min MWh deviation into average MW power imbalance (15 min = 0.25 hr)
    imbalance_mw = centered_imbalance_mwh * 4.0

    abs_mw = abs(imbalance_mw)
    linear_component = 0.025 * imbalance_mw
    convex_component = math.copysign(0.000015 * (abs_mw ** 2), imbalance_mw)

    scarcity_multiplier = 1.2 if (actual_residual_load_mwh is not None and actual_residual_load_mwh > 6000) else 1.0

    # Clamp spread to realistic German intraday/reBAP bounds (-150 to +350 EUR/MWh)
    raw_spread = (linear_component + convex_component) * scarcity_multiplier
    spread = round(max(-150.0, min(350.0, raw_spread)), 2)
    proxy_price = round(day_ahead_price + spread, 2)

    if imbalance_mw > 350:
        regime = "SHORT_SCARCITY"
    elif imbalance_mw < -350:
        regime = "LONG_SURPLUS"
    else:
        regime = "BALANCED"

    return SpreadEstimate(
        imbalance_price_proxy_eur_mwh=proxy_price,
        price_spread_eur_mwh=spread,
        market_regime=regime,
    )
