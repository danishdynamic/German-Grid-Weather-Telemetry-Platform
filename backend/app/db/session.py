import os
import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv

load_dotenv()

def get_dsn() -> str:
    host = os.getenv("POSTGRES_HOST", "localhost")
    port = os.getenv("POSTGRES_PORT", "5433")
    dbname = os.getenv("POSTGRES_DB", "german_energy")
    user = os.getenv("POSTGRES_USER", "energy_user")
    password = os.getenv("POSTGRES_PASSWORD", "energy_pass")
    return f"host={host} port={port} dbname={dbname} user={user} password={password}"

def get_db_connection():
    conn = psycopg.connect(get_dsn(), row_factory=dict_row)
    try:
        yield conn
    finally:
        conn.close()
