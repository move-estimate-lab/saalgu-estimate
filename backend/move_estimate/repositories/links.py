import json
from ..validation import json_dump


def insert(connection, link_id, kind, revoke_hash, pin_hash, expires, data):
    connection.execute(
        "INSERT INTO links(id,kind,revoke,pin,expires,attempts,payload) VALUES(?,?,?,?,?,0,?)",
        (link_id, kind, revoke_hash, pin_hash, expires, json_dump(data)),
    )


def revoke(connection, link_id, revoke_hash):
    connection.execute("DELETE FROM links WHERE id=? AND revoke=?", (link_id, revoke_hash))


def find(connection, link_id):
    row = connection.execute("SELECT kind,pin,expires,payload FROM links WHERE id=?", (link_id,)).fetchone()
    if row is None:
        return None
    return {**dict(row), "payload": json.loads(row["payload"])}


def record_failure(connection, link_id):
    connection.execute("UPDATE links SET attempts=attempts+1 WHERE id=?", (link_id,))


def consume(connection, link_id):
    connection.execute("DELETE FROM links WHERE id=?", (link_id,))
