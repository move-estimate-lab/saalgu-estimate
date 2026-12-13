"""A family link carries a price summary, never the draft or an arbitrary nested record."""
from ..validation import checked_text
from .charges import read_quote
from .estimate import read_conditions


def family_summary(source):
    return {
        "quote": read_quote(source.get("quote"), legacy=True),
        "size": checked_text(source["size"], 400000),
        "service": checked_text(source["service"]),
        "date": checked_text(source["date"]),
    }


def shared_fields(kind, source):
    if not isinstance(source, dict):
        raise ValueError("invalid shared data")
    if kind == "family":
        return family_summary(source)
    if kind == "resume":
        return read_conditions(source)
    raise ValueError("invalid link kind")
