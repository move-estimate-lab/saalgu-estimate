"""Local building lookup. Only the public directory is persisted."""
from .config import ROOT, DATA
from .dto.address import directory_row
from .repositories import buildings
from .services.building_search import closest_matches, index_entry, patterns

SOURCE = ROOT / "directory" / "apartments.jsonl.gz"
CIVIC = ROOT / "directory" / "civic.jsonl"
INDEX = DATA / "public-buildings.sqlite3"


def build():
    if not SOURCE.exists() or buildings.fresh(INDEX, (SOURCE, CIVIC)):
        return
    records = buildings.source_rows(SOURCE, CIVIC)
    buildings.replace(INDEX, map(index_entry, records))


def search(query):
    roads, names = patterns(query)
    matches = closest_matches(buildings.candidates(INDEX, roads, names))
    return [directory_row(place) for place in matches]


if __name__ == "__main__":
    build()
