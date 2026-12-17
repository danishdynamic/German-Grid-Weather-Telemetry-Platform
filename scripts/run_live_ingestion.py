import argparse
import time
from datetime import datetime, timezone

from ingestion.clients.smard import SmardClient
from ingestion.producers.smard_producer import create_producer, publish_smard_batch
from ingestion.producers.weather_producer import sync_weather_to_db

def main():
    parser = argparse.ArgumentParser(description="Unified Live SMARD + Open-Meteo Ingestion Loop")
    parser.add_argument("--interval", type=int, default=300, help="Poll interval in seconds (default: 300s)")
    parser.add_argument("--blocks", type=int, default=1, help="SMARD weekly blocks to check")
    args = parser.parse_args()

    smard_client = SmardClient()
    kafka_producer = create_producer()
    seen_keys: set[str] = set()

    print(f"[ORCHESTRATOR STARTED] Polling SMARD + Open-Meteo every {args.interval}s (Ctrl+C to stop)...")
    try:
        while True:
            now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
            smard_count = publish_smard_batch(
                smard_client, kafka_producer, num_blocks=args.blocks, seen_keys=seen_keys
            )
            weather_count = sync_weather_to_db(past_days=2)
            print(
                f"[{now_str}] SMARD -> Kafka: {smard_count} new events | "
                f"Open-Meteo -> TimescaleDB: {weather_count} intervals synced"
            )
            time.sleep(args.interval)
    except KeyboardInterrupt:
        print("\n[ORCHESTRATOR STOPPED]")

if __name__ == "__main__":
    main()
