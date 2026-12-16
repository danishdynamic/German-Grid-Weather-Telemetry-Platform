from fastapi import FastAPI

app = FastAPI(
    title="German Imbalance Price Intelligence",
    description="German electricity market monitoring platform",
    version="0.1.0",
)


@app.get("/")
def root():
    return {
        "message": "German Energy Intelligence API",
        "status": "running",
    }


@app.get("/health")
def health():
    return {
        "status": "healthy"
    }