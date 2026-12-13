"""Read the public datasets and atomically replace the disposable SQLite index."""
from contextlib import closing, contextmanager
import gzip
import json
from pathlib import Path
import sqlite3
import tempfile

from ..errors import StorageUnavailable

# Older indexes omitted street sub-numbers and the civic source.
_SCHEMA = 3


def source_rows(apartments, civic):
    for path, opener, office in ((apartments, gzip.open, False), (civic, open, True)):
        with opener(path, "rt", encoding="utf8") as rows:
            for line in rows:
                yield (*json.loads(line), office)


@contextmanager
def _reader(path):
    try:
        with closing(sqlite3.connect(path.as_uri() + "?mode=ro", uri=True)) as connection:
            yield connection
    except sqlite3.Error as error:
        raise StorageUnavailable() from error


def fresh(index, sources):
    if not index.exists() or index.stat().st_mtime < max(path.stat().st_mtime for path in sources):
        return False
    try:
        with _reader(index) as db:
            return db.execute("PRAGMA user_version").fetchone()[0] == _SCHEMA
    except StorageUnavailable:
        # Only the disposable index is regenerated, never the customer store.
        return False


def replace(index, entries):
    index.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=index.parent) as folder:
        target = Path(folder) / "index"
        with closing(sqlite3.connect(target)) as db:
            db.executescript("""
                CREATE TABLE buildings(name TEXT, address TEXT, dong TEXT, area TEXT, civic INTEGER);
                CREATE TABLE roads(road TEXT, building INTEGER);
                CREATE TABLE names(term TEXT, building INTEGER, main INTEGER);
            """)
            for building, road, terms in entries:
                row = db.execute("INSERT INTO buildings VALUES(?,?,?,?,?)", building).lastrowid
                if road:
                    db.execute("INSERT INTO roads VALUES(?,?)", (road, row))
                db.executemany("INSERT INTO names VALUES(?,?,?)", ((term, row, main) for term, main in terms))
            db.execute("CREATE INDEX by_road ON roads(road)")
            db.execute("CREATE INDEX by_name ON names(term,building,main)")
            db.execute(f"PRAGMA user_version={_SCHEMA}")
            db.commit()
        target.replace(index)


def candidates(index, roads, names):
    if not index.exists() or not (roads or names):
        return
    with _reader(index) as db:
        for road, areas in roads:
            filters = " AND instr(b.area, ?) > 0" * len(areas)
            for row in db.execute(
                """SELECT b.name,b.address,b.dong,b.civic FROM roads r
                   JOIN buildings b ON b.rowid=r.building WHERE r.road=?"""
                + filters + " ORDER BY b.address,b.name LIMIT 4", (road, *areas)
            ):
                yield row, road, road, 0
        for term, areas in names:
            filters = " AND instr(b.area, ?) > 0" * len(areas)
            for row in db.execute(
                """SELECT b.name,b.address,b.dong,b.civic,n.term,n.main FROM names n
                   JOIN buildings b ON b.rowid=n.building WHERE n.term >= ? AND n.term < ?"""
                + filters + " ORDER BY (n.term = ?) DESC, length(n.term), n.main DESC, b.address LIMIT 12",
                (term, term + chr(0x10FFFF), *areas, term),
            ):
                yield row[:4], term, row[4], row[5]
