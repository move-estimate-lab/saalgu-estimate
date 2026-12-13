"""Transport fields shared by the frontend, HTTP adapters and local worker."""
import json
from pathlib import Path


def _read(name):
    return json.loads((Path(__file__).resolve().parents[1] / "quote" / name).read_text(encoding="utf-8"))


def _exposed(group, *audiences):
    return tuple(key for key, allowed in group.items() if not audiences or set(audiences).intersection(allowed))


def _section(group, *audiences):
    return tuple(field for members in group.values() for field in _exposed(members, *audiences))


ESTIMATE = _read("estimate-fields.json")
LIMITS = _read("estimate-limits.json")
INTAKE = _read("intake-fields.json")
REVIEW = _read("review-fields.json")
STOP_NUMBERS = ("0", "1")
STOP_CHOICES = {field + stop: tuple(choices) for field, choices in ESTIMATE["stopChoices"].items()
                for stop in STOP_NUMBERS}
SUMMARY_PLAN = tuple(INTAKE["summaryPlan"])
SPEC_FIELDS = _section(ESTIMATE["item"], "spec")
DIAL = {
    "plan": _section(ESTIMATE["plan"], "dial"),
    "stop": _section(ESTIMATE["stop"], "dial"),
    "item": _section(ESTIMATE["item"], "dial"),
    **{field: _exposed(group, "dial") for field, group in ESTIMATE["nested"].items()},
}


def _pricing_fields(*audiences):
    # The worker can additionally use vetted server-only inputs. A field
    # being editable or shareable never makes it a pricing input.
    values = []
    for section in ("plan", "stop"):
        for kind in ("text", "flag", "positiveInteger"):
            for key in _exposed(ESTIMATE[section].get(kind, {}), *audiences):
                if section == "stop":
                    values.extend(key + index for index in STOP_NUMBERS)
                else:
                    values.append(key)
    return tuple(values)


PRICING = {
    "values": _pricing_fields("preview", "worker"),
    "presence": _pricing_fields("presence"),
    "objects": _exposed(ESTIMATE["plan"]["object"], "preview", "worker"),
    "lists": _exposed(ESTIMATE["plan"]["list"], "preview", "worker"),
    "distance": _exposed(ESTIMATE["nested"]["distance"], "preview", "worker"),
    "looseBreakdown": _exposed(ESTIMATE["nested"]["looseBreakdown"], "worker"),
    "item": _section(ESTIMATE["item"], "preview", "worker"),
}
