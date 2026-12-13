"""Compatibility adapter for callers that still send labelled partial answers."""
from ..validation import checked_text
from .estimate import read_conditions

_plan = {"cargo", "period", "storagePeriod", "pickupTime", "deliveryTime", "requestNote", "staff", "storageKitchen",
         "type", "storagePacking", "size", "date", "pickupDate", "inventory"}
_stop = {"detail", "n", "block", "helpers", "way", "f", "a", "handoff"}
_legacy_fields = _plan | {name + i for name in _stop for i in ("0", "1")}


def read_version(payload):
    version = payload["revision"]
    if type(version) is not int or version < 0:
        raise ValueError("invalid consultation revision")
    return version


def read_edits(payload, previous, working):
    snapshot = payload.get("conditions")
    if "conditions" in payload and not isinstance(snapshot, dict):
        raise ValueError("invalid estimate snapshot")
    updates = payload.get("answers", [] if snapshot is not None and "field" not in payload else [payload])
    if not isinstance(updates, list) or len(updates) > 100:
        raise ValueError("invalid answer batch")
    notes = dict(previous.get("answers", {}))
    edits = {}
    # All question updates are decoded before deriving a new estimate. A note has no pricing field.
    for update in updates:
        label = checked_text(update["item"], 500).strip()
        field = checked_text(update["field"], 20)
        value = update["value"]
        if not label or field != "note" and field not in _legacy_fields:
            raise ValueError("invalid question")
        if field == "note":
            value = checked_text(value, 500).strip()
            if value:
                notes[label] = {"field": field, "value": value}
            else:
                notes.pop(label, None)
        else:
            if value is None:
                raise ValueError("missing answer")
            value = read_conditions({field: value}, strict=True, previous=working)[field]
            if isinstance(value, str):
                value = value.strip()
            notes = {name: answer for name, answer in notes.items() if answer["field"] != field}
            notes[label] = {"field": field, "value": value}
            edits[field] = value
    if snapshot is not None:
        notes = {name: answer for name, answer in notes.items() if answer["field"] == "note"}
    if len(notes) > 200:
        raise ValueError("too many answers")
    return snapshot, edits, notes
