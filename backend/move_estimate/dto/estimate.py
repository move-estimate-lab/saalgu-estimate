"""Transport schema for editable conditions; personal and staff data stay in their envelopes."""
from math import isfinite

from ..contracts import ESTIMATE as _schema, LIMITS as _limits, STOP_CHOICES, STOP_NUMBERS
from ..validation import checked_text

_field_types = {key: kind for kind, keys in _schema["plan"].items() for key in keys}
_field_types.update({key + stop: kind for kind, keys in _schema["stop"].items()
                     for key in keys for stop in STOP_NUMBERS})


def condition_fields(raw):
    return {key: raw[key] for key in raw.keys() & _field_types.keys()}


def _object(key, raw):
    if not isinstance(raw, dict):
        raise ValueError("invalid estimate object")
    allowed = _schema["nested"][key.rstrip("01")]
    if key == "looseBreakdown":
        if not raw or raw.keys() - set(allowed) or any(
            type(value) is not int or not (0 if name in ("packed", "toPack") else 1) <= value <= 2**53 - 1
            for name, value in raw.items()
        ):
            raise ValueError("invalid loose item measurement")
        if "toPack" in raw and raw.keys() - {"packed", "toPack"}:
            raise ValueError("conflicting loose item measurements")
        if raw.get("packed", 0) + raw.get("toPack", 0) > 2**53 - 1:
            raise ValueError("invalid total box count")
        return dict(raw)
    result = {}
    for name in raw.keys() & set(allowed):
        value = raw[name]
        if name in ("regional", "multi"):
            if type(value) is not bool:
                raise ValueError("invalid address flag")
        elif name == "km":
            if type(value) not in (int, float) or not 0 <= value <= 3000 or not isfinite(value):
                raise ValueError("invalid distance")
        elif name == "level":
            if value is not None and type(value) is not int and not (
                type(value) is float and 1 < value < 1000 and value % 1 == 0.5
            ):
                raise ValueError("invalid level")
        else:
            checked_text(value, _limits["text"])
        result[name] = value
    return result


def _item(raw):
    if not isinstance(raw, dict):
        raise ValueError("invalid inventory row")
    bounds = _limits["inventory"]
    count = raw.get("count")
    if type(count) is not int or not bounds["minCount"] <= count <= bounds["maxCount"]:
        raise ValueError("invalid inventory count")
    item = {"name": checked_text(raw.get("name"), bounds["name"]).strip(), "count": count}
    if not item["name"]:
        raise ValueError("empty inventory name")
    for key in _schema["item"]["text"]:
        if key in raw:
            item[key] = checked_text(raw[key], bounds["detail"])
    for key in _schema["item"]["flag"]:
        if key in raw:
            if type(raw[key]) is not bool:
                raise ValueError("invalid inventory flag")
            item[key] = raw[key]
    for key in _schema["item"]["answer"]:
        if key in raw:
            if raw[key] not in _schema["work"]["answers"]:
                raise ValueError("invalid work answer")
            item[key] = raw[key]
    for group in _schema["work"]["exclusive"]:
        if sum(bool(item.get(key)) for key in group) > 1:
            raise ValueError("conflicting work answers")
    return item


def read_conditions(record, *, strict=False, previous=None):
    if not isinstance(record, dict) or strict and record.keys() - _field_types.keys():
        raise ValueError("invalid estimate fields")
    result = {}
    for key in record.keys() & _field_types.keys():
        value, kind = record[key], _field_types[key]
        if value is None:
            continue
        if kind == "text":
            unchanged = previous is not None and previous.get(key) == value
            limit = _limits.get(key, _limits["text"])
            if not isinstance(value, str) or (not unchanged and len(value) > limit):
                raise ValueError("invalid estimate text")
            if key in STOP_CHOICES and value and value not in STOP_CHOICES[key]:
                raise ValueError("invalid stop answer")
            if key in _schema["trim"]:
                value = value.strip()
        elif kind == "positiveInteger" and (type(value) is not int or not 1 <= value <= 2**53 - 1):
            raise ValueError("invalid estimated count")
        elif kind == "flag" and type(value) is not bool:
            raise ValueError("invalid estimate flag")
        elif kind == "object":
            value = _object(key, value)
        elif kind == "list":
            if not isinstance(value, list):
                raise ValueError("invalid estimate list")
            if key == "inventory" and len(value) > _limits["inventory"]["maxItems"]:
                raise ValueError("too many inventory items")
            value = ([_item(row) for row in value] if key == "inventory" else
                     [checked_text(entry, _limits["request"]) for entry in value])
        result[key] = value
    return result


def replace_conditions(record, conditions):
    return {**{key: value for key, value in record.items() if key not in _field_types}, **conditions}
