"""The dial code identifies an ephemeral snapshot. It is never a read credential."""
import re

from ..contracts import DIAL as _fields, ESTIMATE, STOP_NUMBERS
from .estimate import read_conditions
from ..validation import checked_text, digest

_allowed = set(_fields["plan"]) | {key + i for key in _fields["stop"] for i in STOP_NUMBERS}


_objects = {
    **{key: _fields[key] for key in ESTIMATE["plan"]["object"] if key in _fields["plan"]},
    **{key + stop: _fields[key] for key in ESTIMATE["stop"]["object"]
       if key in _fields["stop"] for stop in STOP_NUMBERS},
}


def owner_hash(payload):
    token = checked_text(payload["owner"], 128)
    if len(token) < 32:
        raise ValueError("invalid owner token")
    return digest(token)


def dial_code(payload):
    code = checked_text(payload["code"], 6)
    if not re.fullmatch("[0-9]{6}", code):
        raise ValueError("invalid code")
    return code


def read_handoff(payload):
    if payload.get("consent") is not True:
        raise ValueError("missing handoff consent")
    raw = payload["conditions"]
    if not isinstance(raw, dict) or raw.keys() - _allowed:
        raise ValueError("invalid handoff fields")
    for key, fields in _objects.items():
        if key in raw and (not isinstance(raw[key], dict) or raw[key].keys() - set(fields)):
            raise ValueError("invalid nested handoff fields")
    conditions = read_conditions(raw, strict=True)
    for item in raw.get("inventory") or ():
        if item.keys() - set(_fields["item"]):
            raise ValueError("invalid item fields")
    if not conditions.get("size"):
        raise ValueError("no estimate to share")
    return conditions


def receipt(row):
    if row is None:
        return None
    return {"code": row["code"], "id": row["version"], "expires": row["expires"] * 1000}
