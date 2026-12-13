import base64
from dataclasses import dataclass
from typing import Optional

from ..validation import checked_text, digest, mobile
from ..contracts import INTAKE
from .estimate import condition_fields

# Only customer inputs belong in the intake. The saved quote is calculated here,
# and staff questions are derived from the latest answers when the case is opened.
_intake_fields = frozenset(INTAKE["contact"] + INTAKE["envelope"])


@dataclass(frozen=True)
class Submission:
    request_id: str
    edit_hash: Optional[str]
    record: dict


def parse_submission(payload):
    raw = payload["record"]
    if not isinstance(raw, dict):
        raise ValueError()
    record = condition_fields(raw)
    record.update({key: raw[key] for key in raw.keys() & _intake_fields})
    for key in ("photoConsent", "demoVerified", "call", "simulation"):
        if key in record and type(record[key]) is not bool:
            raise ValueError("invalid intake flag")
    request_id = checked_text(payload["id"], 100)
    if len(request_id) < 24 or not isinstance(record.get("name"), str) or not record["name"].strip():
        raise ValueError()
    record["phone"] = mobile(record.get("phone"))
    if not isinstance(record.get("consents"), dict) or not isinstance(record.get("photos", []), list):
        raise ValueError()
    if any(type(value) is not bool for value in record["consents"].values()):
        raise ValueError()
    for photo in record.get("photos", []):
        if not isinstance(photo, str) or not photo.startswith("data:image/jpeg;base64,"):
            raise ValueError()
        if not base64.b64decode(photo.partition(",")[2], validate=True).startswith(b"\xff\xd8"):
            raise ValueError()
    secret = checked_text(payload.get("editKey", ""))
    return Submission(request_id, digest(secret) if len(secret) >= 32 else None, record)
