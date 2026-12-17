# Docker Infrastructure (`TimescaleDB`, `KRaft Kafka`, `Apache Spark`)

Containerized local data engineering stack tuned for a **16GB RAM** host (~6 GB total memory cap across all 4 services).

---

## Services & Ports

| Service | Container Name | Image | Host Port | Memory Limit | Purpose |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **TimescaleDB** | `energy-timescaledb` | `timescale/timescaledb:latest-pg16` | `5433` → `5432` | `1.5 GB` | PostgreSQL 16 + TimescaleDB hypertables & continuous aggregates |
| **Kafka (KRaft)** | `energy-kafka` | `apache/kafka:3.8.0` | `9092` (host) / `29092` (internal) | `1.5 GB` | Message broker running without Zookeeper |
| **Spark Master** | `energy-spark-master` | `apache/spark:3.5.3` | `8080` (UI) / `7077` (RPC) | `1.0 GB` | Coordinates Spark Structured Streaming micro-batches |
| **Spark Worker** | `energy-spark-worker` | `apache/spark:3.5.3` | `8081` (UI) | `2.0 GB` | Executes streaming tasks (`2 cores`, `1.5 GB` executor RAM) |

---

## Common Commands

From the project root (`german-energy-realtime-platform/`):

```powershell
# Start all containers in the background
docker compose --env-file .env -f docker/docker-compose.yml up -d

# Check container health and port mappings
docker compose -f docker/docker-compose.yml ps

# Stop containers without deleting persisted data volumes
docker compose -f docker/docker-compose.yml stop
```
---

## Notes

* **Database Initialization:** SQL scripts inside `../database/init/` execute automatically when `timescaledb_data` is created for the first time.
* **Spark Dependencies:** Maven JARs (`spark-sql-kafka-0-10`) are persisted in the `spark_ivy_cache` volume so subsequent `spark-submit` runs start without re downloading.
