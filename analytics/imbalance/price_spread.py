import math
from dataclasses import dataclass

@dataclass(frozen=True)
class SpreadEstimate:
    imbalance_price_proxy_eur_mwh: float
    price_spread_eur_mwh: float
    market_regime: str  # "SHORT_SCARCITY" | "BALANCED" | "LONG_SURPLUS"

def estimate_imbalance_price(
    day_ahead_price: float,
    net_imbalance_mwh: float,
    actual_residual_load_mwh: float | None = None,
) -> SpreadEstimate:
    """
    Estimate German 15-min imbalance settlement price proxy from Day-Ahead price
    and physical residual load imbalance (MWh per 15-min interval).

    In Germany (DE-LU):
    - Positive net_imbalance_mwh (> 0) means actual residual load exceeded forecast
      (grid is physically short -> upward balancing activation -> positive price spread).
    - Negative net_imbalance_mwh (< 0) means renewables/load came in looser than forecast
      (grid is physically long -> downward balancing / negative price pressure).
    """
    # Convert 15-min MWh imbalance into average MW power deviation (15 min = 0.25 hr)
    imbalance_mw = net_imbalance_mwh * 4.0

    # Non-linear merit-order sensitivity: small deviations (< 500 MW) move modestly,
    # while large deviations (> 1,500 MW) trigger steep peaking/curtailment pricing.
    abs_mw = abs(imbalance_mw)
    linear_component = 0.018 * imbalance_mw
    convex_component = math.copysign(0.000012 * (abs_mw ** 2), imbalance_mw)

    # Scarcity multiplier when residual thermal demand is already tight (> 35,000 MW)
    scarcity_multiplier = 1.0
    if actual_residual_load_mwh is not None and (actual_residual_load_mwh * 4.0) > 35000:
        scarcity_multiplier = 1.25

    spread = round((linear_component + convex_component) * scarcity_multiplier, 2)
    proxy_price = round(day_ahead_price + spread, 2)

    if imbalance_mw > 400:
        regime = "SHORT_SCARCITY"
    elif imbalance_mw < -400:
        regime = "LONG_SURPLUS"
    else:
        regime = "BALANCED"

    return SpreadEstimate(
        imbalance_price_proxy_eur_mwh=proxy_price,
        price_spread_eur_mwh=spread,
        market_regime=regime,
    )
