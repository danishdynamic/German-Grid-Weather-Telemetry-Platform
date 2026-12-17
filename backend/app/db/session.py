import psycopg
from psycopg.rows import dict_row
from backend.app.core.config import settings

def get_db_connection():
    conn = psycopg.connect(settings.postgres_dsn, row_factory=dict_row)
    try:
        yield conn
    finally:
        conn.close()
