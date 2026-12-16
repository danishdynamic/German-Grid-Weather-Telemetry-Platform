from datetime import datetime
from enum import Enum
from typing import Optional
from pydantic import BaseModel, Field


class SmardMetricType(str, Enum):
    DAY_AHEAD_PRICE = "day_ahead_price"          # 4169 (EUR/MWh)
    ACTUAL_LOAD = "actual_load"                  # 410  (MWh)
    FORECAST_LOAD = "forecast_load"              # 411  (MWh)
    WIND_ONSHORE_ACTUAL = "wind_onshore_actual"  # 4067 (MWh)
    WIND_OFFSHORE_ACTUAL = "wind_offshore_actual"# 1225 (MWh)
    SOLAR_ACTUAL = "solar_actual"                # 4068 (MWh)
    RENEWABLES_FORECAST = "renewables_forecast"  # 122  (MWh)


class SmardRawEvent(BaseModel):
    """Single 15-minute data point ingested from SMARD into Kafka."""
    event_time: datetime = Field(..., description="UTC start timestamp of the 15-min interval")
    filter_id: str = Field(..., description="SMARD filter ID (e.g., '4169', '410')")
    region: str = Field(..., description="SMARD region code ('DE-LU' or 'DE')")
    metric_type: SmardMetricType
    value: float = Field(..., description="Numeric value in EUR/MWh or MWh")
    unit: str = Field(..., description="'EUR/MWh' or 'MWh'")
    ingested_at: datetime = Field(..., description="UTC timestamp when fetched from SMARD")


class ImbalanceIntervalEvent(BaseModel):
    """Joined 15-minute grid & market snapshot output by Spark Structured Streaming."""
    interval_start: datetime
    region: str = "DE-LU"
    day_ahead_price_eur_mwh: Optional[float] = None
    actual_load_mwh: Optional[float] = None
    forecast_load_mwh: Optional[float] = None
    wind_onshore_mwh: Optional[float] = None
    wind_offshore_mwh: Optional[float] = None
    solar_mwh: Optional[float] = None
    renewables_forecast_mwh: Optional[float] = None

    # Derived imbalance metrics
    actual_renewables_mwh: Optional[float] = None
    actual_residual_load_mwh: Optional[float] = None
    forecast_residual_load_mwh: Optional[float] = None
    net_imbalance_mwh: Optional[float] = Field(
        None,
        description="Actual Residual Load - Forecast Residual Load (+ = grid short, - = grid long)"
    )
    imbalance_price_proxy_eur_mwh: Optional[float] = Field(
        None,
        description="Estimated imbalance settlement price derived from Day-Ahead + residual stress"
    )
    price_spread_eur_mwh: Optional[float] = Field(
        None,
        description="Imbalance Price Proxy - Day-Ahead Price"
    )


class AnomalyAlertEvent(BaseModel):
    """Alert triggered when imbalance volume or price spread exceeds z-score thresholds."""
    detected_at: datetime
    interval_start: datetime
    alert_type: str  # e.g., "GRID_SHORT_SPIKE", "NEGATIVE_PRICE_RISK", "FORECAST_DRIFT"
    severity: str    # "WARNING" | "CRITICAL"
    net_imbalance_mwh: float
    price_spread_eur_mwh: float
    z_score: float
    message: str
