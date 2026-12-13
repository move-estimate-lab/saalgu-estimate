import hmac, secrets
from .repositories import links
from .dto.sharing import shared_fields
from .services.sharing import link_policy
from .validation import digest, checked_text


def create(connection, payload, now):
    kind = payload["kind"]
    data = shared_fields(kind, payload["data"])
    token = secrets.token_urlsafe(24)
    secret = secrets.token_urlsafe(24)
    pin = f"{secrets.randbelow(1000000):06d}"
    expiry = now + link_policy(kind).lifetime_seconds
    links.insert(connection, digest(token), kind, digest(secret), digest(token + pin), expiry, data)
    return dict(token=token, revoke=secret, pin=pin, expires=expiry)


def revoke(connection, payload, now):
    links.revoke(connection, digest(checked_text(payload["token"])), digest(checked_text(payload["revoke"])))
    return {"ok": True}


def read(connection, payload, now):
    token = checked_text(payload["token"])
    link_id = digest(token)
    row = links.find(connection, link_id)
    if not row:
        return {"denied": True}
    if not hmac.compare_digest(
        row["pin"], digest(token + checked_text(payload["pin"], 12))
    ):
        links.record_failure(connection, link_id)
        return {"denied": True}
    if link_policy(row["kind"]).single_use:
        links.consume(connection, link_id)
    return {
        "kind": row["kind"],
        "data": shared_fields(row["kind"], row["payload"]),
        "expires": row["expires"],
    }
