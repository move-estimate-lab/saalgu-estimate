"""Reconstruct a consultation's editable draft and the audit delta against its intake."""
def working_record(original, previous):
    working = {**original, **previous.get("changes", {})}
    for key in previous.get("removed", []):
        working.pop(key, None)
    return working


def revision(original, estimate, answers, version):
    working = estimate.record
    # Legacy labelled answers must match the normalized effective estimate too.
    answers = {
        label: dict(answer, value=working[answer["field"]]) if answer["field"] in working else answer
        for label, answer in answers.items()
        if answer["field"] == "note" or answer["field"] in working
    }
    return {
        "answers": answers,
        "changes": {key: value for key, value in working.items()
                    if key not in original or original[key] != value},
        "removed": sorted(original.keys() - working.keys()),
        "quote": estimate.quote,
        "revision": version + 1,
    }
