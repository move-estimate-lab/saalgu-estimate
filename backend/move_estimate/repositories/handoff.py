"""Isolated from intake records: a caller has not applied for a move."""
import json


def current(connection, owner, now):
    return connection.execute(
        "SELECT code,version,expires FROM dial_tickets WHERE owner_hash=? AND expires>?",
        (owner, now),
    ).fetchone()


def try_replace(connection, owner, code, version, expires, encoded):
    # The owner key is unique. A code collision must not delete the earlier ticket.
    cursor = connection.execute("""
        INSERT INTO dial_tickets(code,owner_hash,version,expires,payload)
        SELECT ?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM dial_tickets WHERE code=?)
        ON CONFLICT(owner_hash) DO UPDATE SET code=excluded.code,version=excluded.version,
            expires=excluded.expires,payload=excluded.payload
        """, (code, owner, version, expires, encoded, code))
    return cursor.rowcount == 1


def lookup(connection, code, now):
    row = connection.execute(
        "SELECT code,version,expires,payload FROM dial_tickets WHERE code=? AND expires>?",
        (code, now),
    ).fetchone()
    if row is not None:
        return {**dict(row), "payload": json.loads(row["payload"])}


def active(connection, code, version, now):
    return connection.execute(
        "SELECT 1 FROM dial_tickets WHERE code=? AND version=? AND expires>?",
        (code, version, now),
    ).fetchone() is not None


def revoke(connection, owner, version):
    connection.execute("DELETE FROM dial_tickets WHERE owner_hash=? AND version=?", (owner, version))
