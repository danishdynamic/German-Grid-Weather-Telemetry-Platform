import argparse
import os
import time
from datetime import datetime, timezone
from confluent_kafka import Producer
from dotenv import load_dotenv

from ingestion.clients.smard import SMARD_SERIES, SmardClient
from ingestion.utils.normalizer import normalize_smard_points

load_dotenv()

KAFKA_BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "localhost:9092")
RAW_TOPIC = "smard-raw-metrics"


def delivery_report(err, msg):
    if err is not None:
        print(f"[ERROR] Delivery failed for key {msg.key()}: {err}")


def create_producer() -> Producer:
    return Producer(
        {
            "bootstrap.servers": KAFKA_BOOTSTRAP_SERVERS,
            "client.id": "smard-ingestion-producer",
            "acks": "all",
            "linger.ms": 50,
        }
    )


def publish_smard_batch(
    client: SmardClient,
    producer: Producer,
    num_blocks: int = 1,
    seen_keys: set[str] | None = None,
) -> int:
    """Fetch all 7 SMARD series and publish new events to Kafka."""
    ingested_at = datetime.now(timezone.utc)
    sent_count = 0

    for config in SMARD_SERIES:
        raw_points = client.fetch_recent_points(config, num_blocks=num_blocks)
        events = normalize_smard_points(config, raw_points, ingested_at=ingested_at)

        for event in events:
            # Deterministic key: ensures same interval+metric always routes to the same partition
            msg_key = f"{event.event_time.isoformat()}_{event.filter_id}"
            if seen_keys is not None:
                if msg_key in seen_keys:
                    continue
                seen_keys.add(msg_key)

            producer.produce(
                topic=RAW_TOPIC,
                key=msg_key.encode("utf-8"),
                value=event.model_dump_json().encode("utf-8"),
                callback=delivery_report,
            )
            sent_count += 1

    producer.flush()
    return sent_count


def main():
    parser = argparse.ArgumentParser(description="SMARD to Kafka Ingestion Producer")
    parser.add_argument(
        "--mode",
        choices=["backfill", "live"],
        default="backfill",
        help="'backfill' publishes once and exits; 'live' polls continuously.",
    )
    parser.add_argument(
        "--blocks",
        type=int,
        default=1,
        help="Number of weekly SMARD blocks to fetch (default: 1 = current week).",
    )
    parser.add_argument(
        "--interval",
        type=int,
        default=300,
        help="Polling interval in seconds for live mode (default: 300s = 5 mins).",
    )
    args = parser.parse_args()

    client = SmardClient()
    producer = create_producer()
    seen_keys: set[str] = set()

    print(f"Connected to Kafka at {KAFKA_BOOTSTRAP_SERVERS} | Topic: {RAW_TOPIC}")

    if args.mode == "backfill":
        count = publish_smard_batch(client, producer, num_blocks=args.blocks)
        print(f"[BACKFILL COMPLETE] Published {count} SMARD events to '{RAW_TOPIC}'.")
    else:
        print(f"[LIVE MODE] Polling every {args.interval}s (Press Ctrl+C to stop)...")
        try:
            while True:
                count = publish_smard_batch(
                    client, producer, num_blocks=args.blocks, seen_keys=seen_keys
                )
                now_str = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
                print(f"[{now_str}] Published {count} new events (Total tracked: {len(seen_keys)})")
                time.sleep(args.interval)
        except KeyboardInterrupt:
            print("\nStopping SMARD live producer...")


if __name__ == "__main__":
    main()
