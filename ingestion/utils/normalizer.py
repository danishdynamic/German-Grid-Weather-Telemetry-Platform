from datetime import datetime, timezone
from typing import Iterable, List, Tuple
from ingestion.clients.smard import SmardSeriesConfig
from streaming.schemas.events import SmardMetricType, SmardRawEvent


def normalize_smard_points(
    config: SmardSeriesConfig,
    raw_points: Iterable[Tuple[int, float]],
    ingested_at: datetime | None = None,
) -> List[SmardRawEvent]:
    """Convert raw SMARD [timestamp_ms, value] pairs into validated SmardRawEvent models."""
    fetch_time = ingested_at or datetime.now(timezone.utc)
    seen_timestamps: set[int] = set()
    events: List[SmardRawEvent] = []

    for ts_ms, val in raw_points:
        if ts_ms in seen_timestamps:
            continue
        seen_timestamps.add(ts_ms)

        event_dt = datetime.fromtimestamp(ts_ms / 1000.0, tz=timezone.utc)
        events.append(
            SmardRawEvent(
                event_time=event_dt,
                filter_id=config.filter_id,
                region=config.region,
                metric_type=SmardMetricType(config.metric_type),
                value=round(val, 4),
                unit=config.unit,
                ingested_at=fetch_time,
            )
        )

    return events
