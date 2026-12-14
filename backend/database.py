from pathlib import Path
import sqlite3

DEFAULT_DB_PATH = Path(__file__).resolve().parent / "quotes.db"


def get_connection(db_path: str) -> sqlite3.Connection:
    """Open a SQLite connection with row factory and busy timeout."""
    conn = sqlite3.connect(db_path, timeout=15.0, isolation_level=None)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA busy_timeout = 15000;")
    return conn


def init_db(db_path: str) -> None:
    """Create the quotes table and uniqueness constraint if missing."""
    conn = get_connection(db_path)
    try:
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("BEGIN IMMEDIATE")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS quotes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                quote_text TEXT NOT NULL UNIQUE,
                author TEXT NOT NULL,
                fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.execute("COMMIT")
    except Exception:
        conn.execute("ROLLBACK")
        raise
    finally:
        conn.close()


def serialize_quote(row: sqlite3.Row) -> dict:
    """Convert a quotes table row into an API-ready dictionary."""
    return {
        "id": row["id"],
        "quote_text": row["quote_text"],
        "author": row["author"],
        "fetched_at": row["fetched_at"],
    }


def save_unique_quote(db_path: str, quote_text: str, author: str) -> tuple[dict, bool]:
    """Insert a quote only if quote_text does not already exist.

    Returns (quote_dict, saved_new_record).
    """
    cleaned_text = quote_text.strip()
    cleaned_author = author.strip()
    if not cleaned_text or not cleaned_author:
        raise ValueError("Quote text and author must be non-empty.")

    conn = get_connection(db_path)
    try:
        conn.execute("BEGIN IMMEDIATE")
        cursor = conn.execute(
            "INSERT OR IGNORE INTO quotes (quote_text, author) VALUES (?, ?)",
            (cleaned_text, cleaned_author),
        )
        saved = cursor.rowcount == 1
        row = conn.execute(
            "SELECT id, quote_text, author, fetched_at FROM quotes WHERE quote_text = ?",
            (cleaned_text,),
        ).fetchone()
        conn.execute("COMMIT")
        return serialize_quote(row), saved
    except Exception:
        try:
            conn.execute("ROLLBACK")
        except sqlite3.Error:
            pass
        raise
    finally:
        conn.close()


def get_recent_quotes(db_path: str, limit: int = 10) -> tuple[list[dict], int]:
    """Fetch the latest quotes ordered newest-first alongside total saved count."""
    conn = get_connection(db_path)
    try:
        rows = conn.execute(
            """
            SELECT id, quote_text, author, fetched_at
            FROM quotes
            ORDER BY fetched_at DESC, id DESC
            LIMIT ?
            """,
            (limit,),
        ).fetchall()
        total_saved = conn.execute("SELECT COUNT(*) FROM quotes").fetchone()[0]
        return [serialize_quote(row) for row in rows], total_saved
    finally:
        conn.close()


def check_db_health(db_path: str) -> int:
    """Verify database connectivity and return total quote count."""
    conn = get_connection(db_path)
    try:
        conn.execute("SELECT 1").fetchone()
        return conn.execute("SELECT COUNT(*) FROM quotes").fetchone()[0]
    finally:
        conn.close()
