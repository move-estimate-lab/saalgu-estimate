"""SQLite lifetime and transaction boundaries for the temporary store."""
from contextlib import closing, contextmanager
import sqlite3
import threading
import time

from .config import DATA
from .errors import StorageUnavailable


def _connect():
    connection = sqlite3.connect(DATA / "quotes.sqlite3", timeout=10)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA secure_delete=ON")
    return connection


_ready = threading.Event()
_setup = threading.Lock()


def initialize():
    """Migrate once at startup, including when used without the HTTP server."""
    if _ready.is_set():
        return
    with _setup:
        if _ready.is_set():
            return
        with closing(_connect()) as connection, connection:
            connection.executescript("""
                BEGIN IMMEDIATE;
                CREATE TABLE IF NOT EXISTS requests(
                    id TEXT PRIMARY KEY, created INTEGER, expires INTEGER, payload TEXT NOT NULL,
                    status TEXT DEFAULT '대기');
                CREATE TABLE IF NOT EXISTS dial_tickets(
                    code TEXT PRIMARY KEY, owner_hash TEXT UNIQUE NOT NULL, version TEXT NOT NULL,
                    expires INTEGER NOT NULL, payload TEXT NOT NULL);
                CREATE TABLE IF NOT EXISTS links(
                    id TEXT PRIMARY KEY, kind TEXT, revoke TEXT, pin TEXT, expires INTEGER,
                    attempts INTEGER, payload TEXT);
                CREATE INDEX IF NOT EXISTS dial_expiry ON dial_tickets(expires);
                CREATE INDEX IF NOT EXISTS request_expiry ON requests(expires);
                CREATE INDEX IF NOT EXISTS link_expiry ON links(expires);
            """)
            columns = {row["name"] for row in connection.execute("PRAGMA table_info(requests)")}
            for name, definition in (
                ("edit_hash", "TEXT"),
                ("consultation", "TEXT NOT NULL DEFAULT '{}'"),
                ("reviewed", "TEXT NOT NULL DEFAULT '[]'"),
            ):
                if name not in columns:
                    connection.execute(f"ALTER TABLE requests ADD COLUMN {name} {definition}")
        _ready.set()


def db():
    initialize()
    return _connect()


def clean(connection, now):
    connection.execute("DELETE FROM dial_tickets WHERE expires<=?", (now,))
    connection.execute("DELETE FROM links WHERE expires<=? OR attempts>=8", (now,))
    connection.execute("DELETE FROM requests WHERE expires<=?", (now,))


@contextmanager
def _session():
    try:
        with closing(db()) as connection:
            yield connection
    except sqlite3.Error as error:
        raise StorageUnavailable() from error


@contextmanager
def read_session():
    with _session() as connection:
        connection.execute("PRAGMA query_only=ON")
        yield connection, int(time.time())


@contextmanager
def write_session():
    # Compute expiration after acquiring the lock. A waiting writer might otherwise
    # revive an expired ticket or use a stale consultation revision.
    with _session() as connection, connection:
        connection.execute("BEGIN IMMEDIATE")
        now = int(time.time())
        clean(connection, now)
        yield connection, now


def purge_expired():
    with _session() as connection, connection:
        clean(connection, int(time.time()))
