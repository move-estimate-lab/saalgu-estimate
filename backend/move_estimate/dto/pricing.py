"""Project a private record to the facts required by the trusted local domain worker."""
from ..contracts import PRICING as _fields, STOP_CHOICES, STOP_NUMBERS
from .charges import read_quote
from .estimate import condition_fields, read_conditions


def pricing_facts(conditions, time=None, *, legacy_edit=False):
    facts = {key: conditions[key] for key in _fields["values"] if key in conditions}
    for key in _fields["objects"]:
        if key in conditions:
            facts[key] = {field: conditions[key][field] for field in _fields[key] if field in conditions[key]}
    if isinstance(time, str):
        facts["time"] = time
    if "inventory" in _fields["lists"] and "inventory" in conditions:
        facts["inventory"] = [{k: item[k] for k in _fields["item"]
                               if k in item and (k != "description" or item["name"] != "기타")}
                              for item in conditions["inventory"]]
    for key in ("requests", "requestNote", "cargo"):
        if conditions.get(key):
            facts[key] = ["추가 요청"] if key == "requests" else "추가 요청"
    for stop in STOP_NUMBERS:
        if "building" in conditions.get("evidence" + stop, {}).values():
            facts["evidence" + stop] = {"source": "building"}
    # Legacy partial commands must see which private details to clear when a street
    # changes. Opaque markers encode field presence, never the underlying text.
    # The normal path only needs explicitly marked presence (e.g. a
    # delivery time). Legacy partial edits also need the old stop's keys.
    markers = conditions.keys() if legacy_edit else _fields["presence"]
    for key in markers:
        if key in conditions and key not in facts:
            value = conditions[key]
            if isinstance(value, dict):
                facts[key] = {"present": True}
            elif isinstance(value, str):
                # A private choice needs only the key for legacy address clearing.
                # Never send its value or make "present" a possible enum answer.
                facts[key] = "present" if value and key not in STOP_CHOICES else ""
            elif isinstance(value, bool):
                facts[key] = value
    return facts


def read_evaluation(result):
    """Treat a broken worker contract as an unavailable quote, never as client input."""
    if isinstance(result, dict) and result.get("invalid") is True:
        raise ValueError("invalid pricing conditions")
    if not isinstance(result, dict) or not isinstance(result.get("quote"), dict):
        raise RuntimeError("quote engine unavailable")
    try:
        quote = read_quote(result["quote"])
        values = read_conditions(result.get("values"), strict=True)
        removed = result.get("removed")
        if not isinstance(removed, list) or not all(isinstance(key, str) for key in removed):
            raise ValueError("invalid removed fields")
        if len(condition_fields(dict.fromkeys(removed))) != len(removed) or values.keys() & set(removed):
            raise ValueError("inconsistent condition patch")
    except ValueError as error:
        raise RuntimeError("invalid quote result") from error
    return {"quote": quote, "values": values, "removed": removed}
