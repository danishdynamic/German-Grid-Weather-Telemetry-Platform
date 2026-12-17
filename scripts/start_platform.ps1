# Start full German Energy Real-Time Imbalance Platform on Windows
Write-Host "1. Starting Docker infrastructure (TimescaleDB, Kafka, Spark)..." -ForegroundColor Cyan
docker compose --env-file .env -f docker/docker-compose.yml up -d

Write-Host "2. Launching Spark Structured Streaming job in background..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "docker exec -it energy-spark-master /opt/spark/bin/spark-submit --packages org.apache.spark:spark-sql-kafka-0-10_2.12:3.5.3 /opt/spark/work-dir/streaming/spark_jobs/smard_stream.py"

Write-Host "3. Starting Live SMARD + Open-Meteo Ingestion Poller..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", ".venv\Scripts\activate; python -m scripts.run_live_ingestion --interval 300"

Write-Host "4. Starting FastAPI Backend on http://localhost:8000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", ".venv\Scripts\activate; uvicorn backend.app.main:app --port 8000"

Write-Host "5. Starting React Frontend on http://localhost:5173..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev"

Write-Host "`nAll services launched! Open http://localhost:5173 in your browser." -ForegroundColor Green
