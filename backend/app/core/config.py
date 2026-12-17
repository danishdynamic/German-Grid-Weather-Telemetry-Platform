import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()

@dataclass(frozen=True)
class Settings:
    app_name: str = os.getenv("APP_NAME", "German Energy Real-Time Imbalance Platform")
    postgres_host: str = os.getenv("POSTGRES_HOST", "localhost")
    postgres_port: str = os.getenv("POSTGRES_PORT", "5433")
    postgres_db: str = os.getenv("POSTGRES_DB", "german_energy")
    postgres_user: str = os.getenv("POSTGRES_USER", "energy_user")
    postgres_password: str = os.getenv("POSTGRES_PASSWORD", "energy_pass")
    cors_origins: tuple[str, ...] = ("http://localhost:5173", "http://127.0.0.1:5173")

    @property
    def postgres_dsn(self) -> str:
        return (
            f"host={self.postgres_host} "
            f"port={self.postgres_port} "
            f"dbname={self.postgres_db} "
            f"user={self.postgres_user} "
            f"password={self.postgres_password}"
        )

settings = Settings()
