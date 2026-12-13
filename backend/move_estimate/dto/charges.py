"""Cost records shared by the worker response and the limited family projection."""
from datetime import date

from ..validation import checked_text


def price_range(row):
    if not isinstance(row, dict):
        return False
    low, high = row.get("low"), row.get("high")
    return type(low) is int and type(high) is int and 0 <= low <= high <= 2**53 - 1


def _stop(value):
    if type(value) is not int or value not in (0, 1):
        raise ValueError("invalid charge stop")
    return value


def pending_stops(values):
    if not isinstance(values, list) or len(values) > 2:
        raise ValueError("invalid pending stops")
    stops = [_stop(value) for value in values]
    if len(stops) != len(set(stops)):
        raise ValueError("duplicate pending stops")
    return stops


def charge_fields(row):
    if not price_range(row):
        raise ValueError("invalid charge amount")
    fields = {key: row[key] for key in ("low", "high")}
    for key in ("label", "summary"):
        fields[key] = checked_text(row.get(key), 2000)
    # Old saved records lack identifiers. Never infer a stop from their wording here.
    if "kind" in row:
        kind = row["kind"]
        if not isinstance(kind, str) or not kind.isascii() or not kind.isidentifier() or len(kind) > 64:
            raise ValueError("invalid charge kind")
        fields["kind"] = kind
    if fields.get("kind") == "carry":
        fields["stop"] = _stop(row.get("stop"))
    elif "stop" in row:
        raise ValueError("unexpected charge stop")
    return fields


def _price_option(row):
    if not price_range(row) or type(row.get("storageExtra")) is not bool:
        raise ValueError("invalid comparison option")
    result = {key: row[key] for key in ("low", "high", "storageExtra")}
    for key in ("type", "label"):
        result[key] = checked_text(row.get(key), 2000)
    for key, choices in (("staff", ("필요해요", "필요 없어요", "상담 후 결정")), ("help", ("있음", "없음", "미정"))):
        if key in row:
            if row[key] not in choices:
                raise ValueError("invalid comparison scope")
            result[key] = row[key]
    if "carryExtra" in row:
        if type(row["carryExtra"]) is not bool:
            raise ValueError("invalid comparison flag")
        result["carryExtra"] = row["carryExtra"]
    return result


def _text_list(values):
    if not isinstance(values, list):
        raise ValueError("invalid pricing notes")
    return [checked_text(value, 2000) for value in values]


def read_quote(raw, *, legacy=False):
    """Return only displayed price facts. Saved estimates can predate charge identifiers."""
    if not price_range(raw) or not isinstance(raw.get("lines"), list):
        raise ValueError("invalid price range")
    if type(raw.get("rangeOnly", False)) is not bool:
        raise ValueError("invalid comparison flag")
    result = {key: raw[key] for key in ("low", "high", "rangeOnly") if key in raw}
    for key in ("version", "vehicle", "distanceBasis"):
        result[key] = checked_text(raw.get(key), 2000)
    if "quotedOn" in raw:
        day = checked_text(raw["quotedOn"], 10)
        if date.fromisoformat(day).isoformat() != day:
            raise ValueError("invalid quote date")
        result["quotedOn"] = day
    result["missing"] = _text_list(raw.get("missing"))
    if "pendingCosts" in raw or not (legacy and raw.get("rangeOnly")):
        result["pendingCosts"] = _text_list(raw.get("pendingCosts"))
    lines = result["lines"] = [charge_fields(line) for line in raw["lines"]]
    if raw.get("rangeOnly"):
        options = raw.get("options")
        if (not isinstance(options, list) or not options or lines or "fixedAmount" in raw
                or "pendingCarryStops" in raw):
            raise ValueError("invalid comparison")
        result["options"] = [_price_option(option) for option in options]
        if (min(row["low"] for row in options) != raw["low"] or
                max(row["high"] for row in options) != raw["high"]):
            raise ValueError("inconsistent comparison")
        return result

    identified = any("kind" in line for line in lines)
    if not lines or (not legacy or identified) and any("kind" not in line for line in lines):
        raise ValueError("missing charge")
    if any(sum(line[key] for line in lines) != raw[key] for key in ("low", "high")):
        raise ValueError("inconsistent total")
    if "pendingCarryStops" in raw:
        result["pendingCarryStops"] = pending_stops(raw["pendingCarryStops"])
    if identified or "pendingCarryStops" in raw:
        if bool(result.get("pendingCarryStops")) != ("운반" in result["pendingCosts"]):
            raise ValueError("inconsistent delivery surcharges")
    if "fixedAmount" in raw:
        if (type(raw["fixedAmount"]) is not int or result["pendingCosts"]
                or not 0 < raw["low"] == raw["high"] == raw["fixedAmount"]):
            raise ValueError("invalid booking amount")
        result["fixedAmount"] = raw["fixedAmount"]
    return result
