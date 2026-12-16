from datetime import datetime, timezone
import requests

BASE_URL = "https://www.smard.de/app/chart_data"

SERIES_TO_TEST = [
    ("Day-Ahead Price", "4169", "DE-LU", "quarterhour"),
    ("Actual Load", "410", "DE", "quarterhour"),
    ("Forecast Load", "411", "DE", "quarterhour"),
    ("Wind Onshore Actual", "4067", "DE", "quarterhour"),
    ("Wind Offshore Actual", "1225", "DE", "quarterhour"),
    ("Solar Actual", "4068", "DE", "quarterhour"),
    ("Wind/Solar Forecast", "122", "DE", "quarterhour"),
]

for name, filter_id, region, res in SERIES_TO_TEST:
    index_url = f"{BASE_URL}/{filter_id}/{region}/index_{res}.json"
    r = requests.get(index_url, timeout=10)
    print(f"\n--- {name} ({filter_id} / {region}) -> HTTP {r.status_code} ---")

    if r.status_code == 200:
        timestamps = r.json().get("timestamps", [])
        latest_ts = timestamps[-1]
        data_url = f"{BASE_URL}/{filter_id}/{region}/{filter_id}_{region}_{res}_{latest_ts}.json"
        series = requests.get(data_url, timeout=10).json().get("series", [])

        valid_points = [pt for pt in series if pt[1] is not None]
        if not valid_points and len(timestamps) > 1:
            prev_ts = timestamps[-2]
            prev_url = f"{BASE_URL}/{filter_id}/{region}/{filter_id}_{region}_{res}_{prev_ts}.json"
            prev_series = requests.get(prev_url, timeout=10).json().get("series", [])
            valid_points = [pt for pt in prev_series if pt[1] is not None]

        print(f"Blocks: {len(timestamps)} | Valid points: {len(valid_points)}")
        if valid_points:
            ts_ms, val = valid_points[-1]
            dt = datetime.fromtimestamp(ts_ms / 1000, tz=timezone.utc)
            print(f"Latest point: {dt.isoformat()} -> {val}")
