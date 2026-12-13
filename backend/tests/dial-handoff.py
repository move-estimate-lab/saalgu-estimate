"""Short-lived phone consultation. No call, submission, customer DB or third-party provider."""
from contextlib import closing
import json
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import time
from unittest.mock import patch
from uuid import uuid4

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def rejected(exception, path, payload):
    try:
        api(path, payload)
    except exception:
        return
    raise AssertionError(path)


with TemporaryDirectory() as folder:
    os.environ["QUOTE_DATA"] = folder
    from move_estimate.application import api
    from move_estimate.config import ADMIN
    from move_estimate.storage import db, clean

    owner, other = str(uuid4()), str(uuid4())
    now = int(time.time())
    facts = dict(size="11~20평", type="포장이사", staff="필요해요",
                 inventory=[dict(name="책상", count=1)], looseItemStatus="있어요", looseBoxCount=4,
                 a0="예시로 1", detail0="201호", f0="2", way0="계단", n0="정문", pending=True)
    payload = dict(owner=owner, conditions=facts, consent=True)
    for bad in (dict(consent=False), dict(consent=1), dict(owner="x"), dict(conditions={}),
                dict(conditions=dict(facts, name="private")), dict(conditions=dict(facts, photos=[])),
                dict(conditions=dict(facts, quote={})), dict(conditions=dict(facts, phone="private")),
                dict(conditions=dict(facts, site0={"extra": "private"}))):
        rejected(ValueError, "dial-issue", {**payload, **bad})
    for count in (None, 0, -1, 1.5, 200, True, "2"):
        rejected(ValueError, "dial-issue", dict(payload, conditions=dict(
            facts, inventory=[dict(name="책상", count=count)])))
    postponed = dict(size="11~20평", type="포장이사", inventoryDeferred=True)
    rejected(ValueError, "dial-issue", dict(payload, conditions=dict(postponed, inventoryDeferred="true")))
    for changes, deferred in [({}, True), ({"inventory": facts["inventory"]}, False),
                              ({"largeItemStatus": "목록이 전부예요", "looseItemStatus": "없어요"}, False)]:
        receipt = api("dial-issue", dict(payload, conditions={**postponed, **changes}))["ticket"]
        viewed = api("dial-read", dict(key=ADMIN, code=receipt["code"]))["ticket"]
        assert bool(viewed["conditions"].get("inventoryDeferred")) == deferred
        api("dial-revoke", dict(owner=owner, id=receipt["id"]))
    assert api("dial-current", dict(owner=owner))["ticket"] is None
    with patch("time.time", return_value=now), patch("secrets.randbelow", return_value=123):
        first = api("dial-issue", payload)["ticket"]
    assert first["code"] == "000123" and first["expires"] == (now + 1800) * 1000
    assert api("dial-current", dict(owner=owner)) == {"ticket": first}
    assert api("dial-current", dict(owner=other))["ticket"] is None
    assert api("staff", dict(key=ADMIN)) == []
    query = dict(key=ADMIN, code=first["code"])
    for path in ("dial-read", "dial-active"):
        rejected(PermissionError, path, dict(query, key="", id=first["id"]))
    assert api("dial-revoke", dict(owner=other, id=first["id"]))["ticket"] is None
    original = api("dial-read", query)["ticket"]
    assert original["quote"] == api("preview", dict(conditions=facts))["quote"]
    assert original["conditions"]["looseBoxCount"] == 4
    assert "owner" not in original and owner not in json.dumps(original)
    assert api("dial-issue", payload)["conflict"]
    with patch("secrets.randbelow", side_effect=[123,456]):
        second = api("dial-issue", dict(payload, owner=other))["ticket"]
    assert second["code"] == "000456"
    with patch("secrets.randbelow", side_effect=[123,456,789]):
        new = api("dial-issue", dict(payload, previous=first["id"]))["ticket"]
    assert new["code"] == "000789"
    assert not api("dial-active", dict(query, id=first["id"]))["active"]
    assert api("dial-read", query)["ticket"] is None
    assert api("dial-revoke", dict(owner=owner, id=first["id"]))["ticket"] == new
    assert api("dial-revoke", dict(owner=owner, id=new["id"]))["ticket"] is None
    assert api("dial-read", dict(query, code=new["code"]))["ticket"] is None
    expired = second["expires"] // 1000
    with patch("time.time", return_value=expired):
        assert api("dial-read", dict(query, code=second["code"]))["ticket"] is None
        assert not api("dial-active", dict(query, code=second["code"], id=second["id"]))["active"]
        assert api("dial-current", dict(owner=other))["ticket"] is None
    with closing(db()) as connection, connection:
        clean(connection, expired)
        assert connection.execute("SELECT count(*) FROM dial_tickets").fetchone()[0] == 0
print("Consent, projection, staff-only lookup, collision, replacement, expiry and revocation PASS")
