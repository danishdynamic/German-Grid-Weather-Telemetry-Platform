from dataclasses import dataclass
from typing import List, Tuple
import requests


@dataclass(frozen=True)
class SmardSeriesConfig:
    metric_type: str
    filter_id: str
    region: str
    unit: str
    resolution: str = "quarterhour"


SMARD_SERIES: List[SmardSeriesConfig] = [
    SmardSeriesConfig("day_ahead_price", "4169", "DE-LU", "EUR/MWh"),
    SmardSeriesConfig("actual_load", "410", "DE", "MWh"),
    SmardSeriesConfig("forecast_load", "411", "DE", "MWh"),
    SmardSeriesConfig("wind_onshore_actual", "4067", "DE", "MWh"),
    SmardSeriesConfig("wind_offshore_actual", "1225", "DE", "MWh"),
    SmardSeriesConfig("solar_actual", "4068", "DE", "MWh"),
    SmardSeriesConfig("renewables_forecast", "122", "DE", "MWh"),
]


class SmardClient:
    BASE_URL = "https://smard.de//app/chart_data"

    def __init__(self, timeout: int = 15):
        self.session = requests.Session()
        self.timeout = timeout

    def get_available_timestamps(self, config: SmardSeriesConfig) -> List[int]:
        url = f"{self.BASE_URL}/{config.filter_id}/{config.region}/index_{config.resolution}.json"
        resp = self.session.get(url, timeout=self.timeout)
        resp.raise_for_status()
        return resp.json().get("timestamps", [])

    def fetch_block(self, config: SmardSeriesConfig, block_timestamp: int) -> List[Tuple[int, float]]:
        url = (
            f"{self.BASE_URL}/{config.filter_id}/{config.region}/"
            f"{config.filter_id}_{config.region}_{config.resolution}_{block_timestamp}.json"
        )
        resp = self.session.get(url, timeout=self.timeout)
        resp.raise_for_status()
        raw_series = resp.json().get("series", [])
        # Drop trailing null intervals (future 15-min slots in the active week)
        return [(int(ts), float(val)) for ts, val in raw_series if val is not None]

    def fetch_recent_points(self, config: SmardSeriesConfig, num_blocks: int = 1) -> List[Tuple[int, float]]:
        timestamps = self.get_available_timestamps(config)
        if not timestamps:
            return []
        target_blocks = timestamps[-num_blocks:]
        points: List[Tuple[int, float]] = []
        for blk in target_blocks:
            points.extend(self.fetch_block(config, blk))
        return points
