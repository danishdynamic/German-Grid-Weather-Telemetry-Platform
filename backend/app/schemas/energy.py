from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel

class KpiSummaryResponse(BaseModel):
    interval_start: datetime
    region: str
    day_ahead_price_eur_mwh: Optional[float]
    imbalance_price_proxy_eur_mwh: Optional[float]
    price_spread_eur_mwh: Optional[float]
    net_imbalance_mwh: Optional[float]
    actual_load_mwh: Optional[float]
    forecast_load_mwh: Optional[float]
    actual_renewables_mwh: Optional[float]
    renewables_forecast_mwh: Optional[float]
    wind_speed_100m_ms: Optional[float]
    shortwave_radiation_wm2: Optional[float]
    temperature_2m_c: Optional[float]
    active_alerts_24h: int

class TimeSeriesPoint(BaseModel):
    interval_start: datetime
    day_ahead_price_eur_mwh: Optional[float]
    imbalance_price_proxy_eur_mwh: Optional[float]
    price_spread_eur_mwh: Optional[float]
    actual_load_mwh: Optional[float]
    forecast_load_mwh: Optional[float]
    actual_renewables_mwh: Optional[float]
    renewables_forecast_mwh: Optional[float]
    net_imbalance_mwh: Optional[float]
    wind_speed_100m_ms: Optional[float]
    shortwave_radiation_wm2: Optional[float]
    temperature_2m_c: Optional[float]

class AlertItem(BaseModel):
    detected_at: datetime
    interval_start: datetime
    alert_type: str
    severity: str
    net_imbalance_mwh: float
    price_spread_eur_mwh: float
    z_score: float
    message: str

class DashboardPayload(BaseModel):
    summary: Optional[KpiSummaryResponse]
    series: List[TimeSeriesPoint]
    alerts: List[AlertItem]
