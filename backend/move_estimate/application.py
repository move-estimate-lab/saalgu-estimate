"""Map commands to use cases. Authorize before acquiring any database connection."""
from dataclasses import dataclass
from typing import Callable, Optional

from . import address_search, directory, handoff, requests, sharing, staff
from .quotes import calculate
from .storage import read_session, write_session
from .validation import checked_text


@dataclass(frozen=True)
class Endpoint:
    handle: Callable
    session: Optional[Callable] = None
    staff_only: bool = False

    def execute(self, payload):
        if self.staff_only:
            staff.authorize(payload)
        if self.session is None:
            return self.handle(payload)
        with self.session() as (connection, now):
            return self.handle(connection, payload, now)


def preview(payload):
    return {"quote": calculate(payload["conditions"])}


def buildings(payload):
    return directory.search(checked_text(payload.get("query"), 100))


# Commands that calculate prices own their short read/write phases. No SQLite
# lock is held across a worker call or an external address search.
ENDPOINTS = {
    "address-search": Endpoint(address_search.search),
    "buildings": Endpoint(buildings),
    "preview": Endpoint(preview),
    "submit": Endpoint(requests.submit),
    "correct-phone": Endpoint(requests.correct_phone, write_session),
    "dial-issue": Endpoint(handoff.issue),
    "dial-current": Endpoint(handoff.current, read_session),
    "dial-revoke": Endpoint(handoff.revoke, write_session),
    "dial-read": Endpoint(handoff.lookup, read_session, staff_only=True),
    "dial-active": Endpoint(handoff.active, read_session, staff_only=True),
    "staff": Endpoint(staff.query, read_session, staff_only=True),
    "answer": Endpoint(staff.answer, staff_only=True),
    "review": Endpoint(staff.review, write_session, staff_only=True),
    "status": Endpoint(staff.status, write_session, staff_only=True),
    "remove": Endpoint(staff.remove, write_session, staff_only=True),
    "link": Endpoint(sharing.create, write_session),
    "revoke": Endpoint(sharing.revoke, write_session),
    # Unlock consumes a one-time link or records a failed PIN.
    "read": Endpoint(sharing.read, write_session),
}


def api(path, payload):
    endpoint = ENDPOINTS.get(path)
    if endpoint is None or not isinstance(payload, dict):
        raise ValueError("invalid request")
    return endpoint.execute(payload)
