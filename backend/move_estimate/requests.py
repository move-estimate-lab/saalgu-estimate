from .dto.submission import parse_submission
from .repositories import requests as records
from .services.intake import correct_contact, require_owner, validate_booking, validate_consents
from .storage import read_session, write_session
from .validation import digest, checked_text, mobile, json_dump
from .quotes import prepare_estimate


def receipt(stored, command):
    result = {"receipt": command.request_id[:10]}
    if command.edit_hash:
        saved_hash, record = stored
        require_owner(saved_hash, command.edit_hash)
        result.update(phone=record["phone"], quote=record["quote"])
    return result


def submit(payload):
    command = parse_submission(payload)
    validate_consents(command.record)
    with read_session() as (connection, now):
        existing = records.current(connection, command.request_id, now)
    if existing is not None:
        return receipt(existing, command)

    estimate = prepare_estimate(command.record)
    validate_booking(command.record, estimate.quote)
    encoded = json_dump(dict(estimate.record, quote=estimate.quote))
    with write_session() as (connection, now):
        records.insert_if_absent(connection, command.request_id, now, now + 30 * 86400, encoded, command.edit_hash)
        return receipt(records.current(connection, command.request_id, now), command)


def correct_phone(connection, payload, now):
    request_id = checked_text(payload["id"], 100)
    stored = records.current(connection, request_id, now)
    if stored is None:
        raise PermissionError()
    saved_hash, record = stored
    require_owner(saved_hash, digest(checked_text(payload.get("editKey", ""))))
    updated = correct_contact(record, mobile(payload.get("phone")))
    if updated is not record:
        records.update_record(connection, request_id, updated)
    return {k: updated.get(k) for k in ("phone", "verification", "demoVerified")}
