import json
from dataclasses import dataclass

from ..contracts import SUMMARY_PLAN
from ..validation import json_dump


def current(connection, request_id, now):
    row = connection.execute(
        "SELECT edit_hash,payload FROM requests WHERE id=? AND expires>?", (request_id, now)
    ).fetchone()
    return (row["edit_hash"], json.loads(row["payload"])) if row else None


def insert_if_absent(connection, request_id, now, expires, encoded, edit_hash):
    connection.execute(
        "INSERT INTO requests(id,created,expires,payload,edit_hash) VALUES(?,?,?,?,?) "
        "ON CONFLICT(id) DO NOTHING", (request_id, now, expires, encoded, edit_hash),
    )


def update_record(connection, request_id, record):
    connection.execute("UPDATE requests SET payload=? WHERE id=?", (json_dump(record), request_id))


def list_current(connection, now):
    # Project only the fields needed by the staff list. Photos and notes stay in storage.
    columns = [
        f"""CASE WHEN '{key}' NOT IN (
                SELECT value FROM json_each(consultation, '$.removed')
            ) THEN coalesce(json_extract(consultation, '$.changes.{key}'),
                            json_extract(payload, '$.{key}')) END AS {key}"""
        for key in SUMMARY_PLAN
    ]
    return connection.execute(f"""
        SELECT id,created,status,json_extract(payload,'$.call') AS call,json_extract(payload,'$.bookingAmount') AS booking_amount,{','.join(columns)}
        FROM requests WHERE expires>? ORDER BY created DESC,rowid DESC
    """, (now,))


@dataclass(frozen=True)
class CaseSnapshot:
    record: dict
    reviewed: list
    consultation: dict
    status: str


def detail(connection, request_id, now):
    row = connection.execute("SELECT payload,reviewed,consultation,status FROM requests WHERE id=? AND expires>?",
                             (request_id, now)).fetchone()
    if row is None:
        raise ValueError()
    return CaseSnapshot(json.loads(row["payload"]), json.loads(row["reviewed"]),
                        json.loads(row["consultation"]), row["status"])


def review_state(connection, request_id):
    row = connection.execute(
        "SELECT reviewed,coalesce(json_extract(consultation,'$.revision'),0) AS revision "
        "FROM requests WHERE id=?", (request_id,)
    ).fetchone()
    if row is None:
        raise ValueError()
    return json.loads(row["reviewed"]), row["revision"]


def save_review(connection, request_id, items):
    connection.execute("UPDATE requests SET reviewed=? WHERE id=?", (json_dump(items), request_id))


def remove(connection, request_id):
    connection.execute("DELETE FROM requests WHERE id=?", (request_id,))


def set_status(connection, request_id, status, expected=None):
    # The write session guards both the comparison and the change.
    row = connection.execute("SELECT status FROM requests WHERE id=?", (request_id,)).fetchone()
    if row is None:
        raise ValueError("request is no longer available")
    if expected is None or expected == row["status"]:
        connection.execute("UPDATE requests SET status=? WHERE id=?", (status, request_id))
        return status
    return row["status"]


def save_consultation(connection, request_id, answers, reviewed):
    connection.execute("UPDATE requests SET consultation=?,reviewed=? WHERE id=?",
                       (json_dump(answers), json_dump(reviewed), request_id))
