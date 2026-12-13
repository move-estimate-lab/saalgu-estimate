"""30-minute consented handoffs. Only an authenticated employee may read the conditions."""
import secrets

from .dto.handoff import dial_code, owner_hash, read_handoff, receipt
from .quotes import prepare_estimate
from .repositories import handoff as tickets
from .storage import write_session
from .validation import checked_text, json_dump

TTL_SECONDS = 30 * 60


def issue(payload):
    owner = owner_hash(payload)
    previous = checked_text(payload.get("previous", ""), 64)
    estimate = prepare_estimate(read_handoff(payload), preview=True)
    encoded = json_dump({"conditions": estimate.record, "quote": estimate.quote})
    with write_session() as (connection, now):
        existing = tickets.current(connection, owner, now)
        if (existing["version"] if existing else "") != previous:
            return {"conflict": True, "ticket": receipt(existing)}
        version = secrets.token_hex(16)
        for _ in range(16):
            code = f"{secrets.randbelow(1_000_000):06d}"
            if existing and code == existing["code"]:
                continue
            if tickets.try_replace(connection, owner, code, version, now + TTL_SECONDS, encoded):
                return {"ticket": receipt(tickets.current(connection, owner, now))}
        raise RuntimeError("could not allocate a dial code")


def current(connection, payload, now):
    return {"ticket": receipt(tickets.current(connection, owner_hash(payload), now))}


def revoke(connection, payload, now):
    owner = owner_hash(payload)
    tickets.revoke(connection, owner, checked_text(payload["id"], 64))
    return {"ticket": receipt(tickets.current(connection, owner, now))}


def lookup(connection, payload, now):
    row = tickets.lookup(connection, dial_code(payload), now)
    return {"ticket": {**receipt(row), **row["payload"]} if row else None}


def active(connection, payload, now):
    return {"active": tickets.active(connection, dial_code(payload), checked_text(payload["id"], 64), now)}
