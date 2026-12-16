from datetime import datetime, timezone
from typing import List
import requests
from pydantic import BaseModel

class WeatherIntervalPoint(BaseModel):
    event_time: datetime
    location_name: str = "DE_COMPOSITE"
    wind_speed_100m_ms: float
    shortwave_radiation_wm2: float
    temperature_2m_c: float
    cloud_cover_pct: float

class OpenMeteoClient:
    BASE_URL = "https://api.open-meteo.com/v1/forecast"

    # Weighted German renewable hubs: Northern Wind (Hamburg) + Southern Solar (Munich)
    HUBS = [
        {"name": "NORTH_WIND", "lat": 53.55, "lon": 9.99},
        {"name": "SOUTH_SOLAR", "lat": 48.14, "lon": 11.58},
    ]

    def __init__(self, timeout: int = 15):
        self.session = requests.Session()
        self.timeout = timeout

    def fetch_minutely_15(self, past_days: int = 3, forecast_days: int = 1) -> List[WeatherIntervalPoint]:
        hub_data = {}
        for hub in self.HUBS:
            params = {
                "latitude": hub["lat"],
                "longitude": hub["lon"],
                "minutely_15": "wind_speed_100m,shortwave_radiation,temperature_2m,cloud_cover",
                "wind_speed_unit": "ms",
                "timezone": "UTC",
                "past_days": past_days,
                "forecast_days": forecast_days,
            }
            resp = self.session.get(self.BASE_URL, params=params, timeout=self.timeout)
            resp.raise_for_status()
            hub_data[hub["name"]] = resp.json().get("minutely_15", {})

        north = hub_data["NORTH_WIND"]
        south = hub_data["SOUTH_SOLAR"]
        times = north.get("time", [])
        points: List[WeatherIntervalPoint] = []

        for i, ts_str in enumerate(times):
            w_north = north["wind_speed_100m"][i]
            w_south = south["wind_speed_100m"][i]
            rad_north = north["shortwave_radiation"][i]
            rad_south = south["shortwave_radiation"][i]
            temp_north = north["temperature_2m"][i]
            temp_south = south["temperature_2m"][i]
            cloud_north = north["cloud_cover"][i]
            cloud_south = south["cloud_cover"][i]

            if None in (w_north, w_south, rad_north, rad_south, temp_north, temp_south, cloud_north, cloud_south):
                continue

            # Parse ISO UTC string (e.g., "2026-12-16T04:15")
            dt = datetime.fromisoformat(ts_str).replace(tzinfo=timezone.utc)

            # Weight wind 70% North / 30% South; weight solar 30% North / 70% South
            composite_wind = round(0.7 * w_north + 0.3 * w_south, 2)
            composite_rad = round(0.3 * rad_north + 0.7 * rad_south, 2)
            composite_temp = round(0.5 * temp_north + 0.5 * temp_south, 2)
            composite_cloud = round(0.5 * cloud_north + 0.5 * cloud_south, 1)

            points.append(
                WeatherIntervalPoint(
                    event_time=dt,
                    location_name="DE_COMPOSITE",
                    wind_speed_100m_ms=composite_wind,
                    shortwave_radiation_wm2=composite_rad,
                    temperature_2m_c=composite_temp,
                    cloud_cover_pct=composite_cloud,
                )
            )

        return points
