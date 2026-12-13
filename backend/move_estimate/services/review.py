"""A confirmation is about particular answers, not the whole case.

Keep the immutable customer payload separate from staff review state. A change
to delivery access must not invalidate an unrelated origin or item check.
"""

from ..contracts import REVIEW, SPEC_FIELDS, STOP_NUMBERS


_ITEM_RULES = {"@" + code: rule for code, rule in REVIEW["item"].items()}
# Earlier receipts used a position in a filtered list. Never interpret it
# as an inventory index when the list is edited.
_PREVIOUS_LISTS = {"@" + rule["previousList"] for rule in _ITEM_RULES.values() if "previousList" in rule}


def _dependencies():
    result = {"@" + code: frozenset(keys) for code, keys in REVIEW["estimate"].items()}
    for code, rule in _ITEM_RULES.items():
        result[code] = frozenset(["inventory", *rule.get("also", [])])
    for code in _PREVIOUS_LISTS:
        result[code] = frozenset(["inventory"])
    for stop in STOP_NUMBERS:
        pending = "pending" if stop == "1" else "originPending"
        for code, fields in REVIEW["stop"].items():
            result["@" + code + stop] = frozenset([pending, *(key + stop for key in fields)])
    return result


_DEPENDENCIES = _dependencies()


def affected_subjects(fields):
    return {code for code, inputs in _DEPENDENCIES.items() if not inputs.isdisjoint(fields)}


def _same_subject(code, item, other):
    if _ITEM_RULES[code]["match"] == "specification":
        # A new destination installation choice cannot change the known
        # appliance capacity. Recheck only when its specification changes.
        return all(item.get(field) == other.get(field) for field in SPEC_FIELDS)
    return item == other


def _remaining_item(code, position, old, new):
    if not position.isdecimal() or len(position) > 5 or int(position) >= len(old):
        return None
    item = old[int(position)]
    if old == new:
        return int(position)
    # Items have no persistent id. Remap only a unique match on both sides.
    # Never carry a check from a removed item onto its former neighbour.
    matches = [i for i, row in enumerate(new) if _same_subject(code, item, row)]
    if len(matches) == 1 and sum(_same_subject(code, item, row) for row in old) == 1:
        return matches[0]
    if _ITEM_RULES[code]["match"] == "specification":
        # Disambiguate identical models with different work requests.
        if old.count(item) == 1 and new.count(item) == 1:
            return new.index(item)
    return None


def retained_checks(previous, before, after):
    changed = {field for field in before.keys() | after.keys() if before.get(field) != after.get(field)}
    reset = affected_subjects(changed)
    kept = []
    for key in previous:
        code, _, position = key.partition("/")
        if code not in reset:
            kept.append(key)
        elif code in _ITEM_RULES and changed.intersection(_DEPENDENCIES[code]) == {"inventory"}:
            index = _remaining_item(code, position, before.get("inventory") or [], after.get("inventory") or [])
            if index is not None:
                kept.append(f"{code}/{index}")
    return sorted(kept)


def update_checklist(previous, item, checked):
    if not item.strip() or type(checked) is not bool:
        raise ValueError()
    if item.startswith("@"):
        code, sep, position = item.partition("/")
        indexed = code in _ITEM_RULES or code in _PREVIOUS_LISTS
        if code not in _DEPENDENCIES or bool(sep) != indexed:
            raise ValueError("unknown review subject")
        if indexed and (not position.isascii() or not position.isdecimal() or len(position) > 5
                        or str(int(position)) != position):
            raise ValueError("invalid reviewed item")
    selected = set(previous)
    if checked:
        selected.add(item)
    else:
        selected.discard(item)
    if len(selected) > 100:
        raise ValueError()
    return sorted(selected)
