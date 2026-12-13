import hmac
from dataclasses import replace
from .config import ADMIN
from .contracts import INTAKE
from .dto.consultation import read_edits, read_version
from .storage import read_session, write_session
from .dto.staff import staff_detail, staff_summary
from .repositories import requests as records
from .quotes import prepare_estimate
from .services.consultation import working_record, revision
from .services.review import affected_subjects, retained_checks, update_checklist
from .validation import checked_text


def authorize(data):
    if not hmac.compare_digest(str(data.get("key", "")).encode(), ADMIN.encode()):
        raise PermissionError()


def _detail(snapshot):
    # Old cases used translated labels, so the client needs to know which
    # original checks no longer apply to the edited quote.
    call = snapshot.consultation
    changed = set(call.get("changes", {})) | set(call.get("removed", []))
    invalid = affected_subjects(changed) if any(not key.startswith("@") for key in snapshot.reviewed) else set()
    return staff_detail(snapshot, invalid)


def query(connection, payload, now):
    if payload.get("id"):
        return _detail(records.detail(connection, checked_text(payload["id"], 100), now))
    return summaries(connection, now)


def summaries(connection, now):
    return [staff_summary(row) for row in records.list_current(connection, now)]


def answer(payload):
    request_id = checked_text(payload["id"], 100)
    version = read_version(payload)
    with read_session() as (connection, now):
        source = records.detail(connection, request_id, now)
    original, call = source.record, source.consultation
    if version != call.get("revision", 0):
        return {"conflict": True}

    # Do not hold a write lock while waiting for the pricing worker.
    working = working_record(original, call)
    snapshot, edits, answers = read_edits(payload, call, working)
    estimate = prepare_estimate(working, conditions=snapshot,
                                edits=edits if snapshot is None else None, stored=True)
    updated = revision(original, estimate, answers, version)
    with write_session() as (connection, now):
        current = records.detail(connection, request_id, now)
        if current.record != original or current.consultation.get("revision", 0) != version:
            return {"conflict": True}
        # A second employee can check off an item during pricing. Reconcile
        # the latest state under the same lock as the revision write.
        reviewed = retained_checks(current.reviewed, working, estimate.record)
        records.save_consultation(connection, request_id, updated, reviewed)
    return _detail(replace(current, consultation=updated, reviewed=reviewed))


def review(connection, payload, now):
    request_id = checked_text(payload["id"], 100)
    previous, version = records.review_state(connection, request_id)
    if "revision" in payload and read_version(payload) != version:
        return {"conflict": True}
    items = update_checklist(previous, checked_text(payload["item"], 500), payload["checked"])
    records.save_review(connection, request_id, items)
    return items


def _after_change(connection, payload, now):
    return {"ok": True} if payload.get("returnList") is False else summaries(connection, now)


def remove(connection, payload, now):
    records.remove(connection, checked_text(payload["id"], 100))
    return _after_change(connection, payload, now)


def status(connection, payload, now):
    if payload["status"] not in INTAKE["statuses"]:
        raise ValueError("invalid status")
    expected = payload.get("expectedStatus")
    if expected is not None and expected not in INTAKE["statuses"]:
        raise ValueError("invalid previous status")
    saved = records.set_status(connection, checked_text(payload["id"], 100), payload["status"], expected)
    if expected is not None:
        return {"status": saved, "conflict": saved != payload["status"]}
    return _after_change(connection, payload, now)
