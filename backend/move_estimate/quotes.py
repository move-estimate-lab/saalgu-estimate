"""Prepare the same estimate for a preview, an intake or a staff correction."""
from dataclasses import dataclass

from .dto.estimate import read_conditions, replace_conditions
from .dto.pricing import pricing_facts
from .providers.pricing_worker import evaluate as _run


@dataclass(frozen=True)
class PreparedEstimate:
    record: dict
    quote: dict


def prepare_estimate(record, *, conditions=None, edits=None, stored=False, preview=False):
    # A staff snapshot replaces editable fields, never the original contact/receipt envelope.
    previous = record if stored else None
    fields = read_conditions(record if conditions is None else conditions, strict=conditions is not None, previous=previous)
    time = record.get("time")
    if stored and not time:
        time = (record.get("quote") or {}).get("quotedOn")
    edit = None
    if edits:
        changes = read_conditions(edits, strict=True, previous=previous)
        edit = {"fields": list(changes), "previous": pricing_facts(fields, time, legacy_edit=True)}
        fields.update(changes)
    saved_dates = {key: record.get(key) for key in ("date", "pickupDate")} if stored else {}
    result = _run(pricing_facts(fields, time, legacy_edit=edit is not None), edit, None if preview else saved_dates)
    for key in result["removed"]:
        fields.pop(key, None)
    fields.update(result["values"])
    return PreparedEstimate(replace_conditions(record, fields), result["quote"])


def calculate(conditions):
    return prepare_estimate(conditions, preview=True).quote
