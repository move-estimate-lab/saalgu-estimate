"""Drive the command boundary with temporary, synthetic data only."""
import os
from pathlib import Path
import sqlite3
import sys
from tempfile import TemporaryDirectory
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def rejects(error, fn, *args):
    try:
        fn(*args)
    except error:
        return
    raise AssertionError("expected " + error.__name__)


with TemporaryDirectory() as folder:
    os.environ["QUOTE_DATA"] = folder
    from move_estimate.application import api
    from move_estimate.config import ADMIN
    from move_estimate.dto.pricing import read_evaluation
    from move_estimate.storage import read_session, write_session
    from move_estimate.errors import StorageUnavailable

    with patch("move_estimate.storage.db", side_effect=AssertionError("unexpected database access")):
        for action in ("answer", "staff", "review", "status", "remove", "dial-read", "dial-active"):
            rejects(PermissionError, api, action, {"key": "unrecognized"})
        rejects(ValueError, api, "unknown", {})
        rejects(ValueError, api, "preview", [])
        rejects(ValueError, api, "preview", {"conditions": {"f0": "1000층"}})
        assert api("preview", {"conditions": {"size": "11~20평"}})["quote"]

    with patch("move_estimate.storage.db", side_effect=sqlite3.OperationalError("busy")):
        rejects(StorageUnavailable, api, "staff", {"key": ADMIN})
        rejects(StorageUnavailable, api, "status", {"key": ADMIN, "id": "none", "status": "대기"})

    with read_session() as (connection, now):
        rejects(sqlite3.OperationalError, connection.execute, "DELETE FROM requests")

    try:
        with write_session() as (connection, now):
            connection.execute("INSERT INTO requests(id,payload,expires) VALUES('test','{}',?)", (now + 60,))
            raise RuntimeError("revert")
    except RuntimeError:
        pass
    assert api("staff", {"key": ADMIN}) == []
    rejects(ValueError, api, "status", {"key": ADMIN, "id": "missing", "status": "상담 중"})
    rejects(ValueError, read_evaluation, {"invalid": True})
    for reply in (None, [], {"unavailable": True}, {"quote": {}}, {"quote": {"low": 1, "high": 1}}):
        rejects(RuntimeError, read_evaluation, reply)

    private = {"contactTime": "excluded", "phone": "excluded", "unexpected": "excluded"}
    data = {
        **private, "size": "11~20평", "n0": "정문", "a0": "가상로 1", "detail0": "302호",
        "serviceDrafts": private, "savedPickup": "excluded", "inactive": private,
        "inventory": [{"count": 2, "name": "책상", "photo": "excluded"}],
        "site0": {"name": "가상 아파트", **private}, "evidence0": {"lift": "building", **private},
        "levelInfo0": {"kind": "지상층", "level": 3, **private},
    }
    link = api("link", {"kind": "resume", "data": data})
    resumed = api("read", link)["data"]
    assert "excluded" not in str(resumed)
    assert resumed["n0"] == "정문" and resumed["detail0"] == "302호"
    assert resumed["site0"]["name"] and resumed["inventory"][0]["count"] == 2
    assert api("read", link)["denied"]

    quote = api("preview", {"conditions": data})["quote"]
    snapshot = dict(data, date="", service="포장이사", quote={**quote, **private})
    link = api("link", {"kind": "family", "data": snapshot})
    summary = api("read", link)["data"]
    assert summary == dict(size=data["size"], quote=quote, date="", service="포장이사")
    assert "excluded" not in str(summary)
    rejects(ValueError, api, "link", {"kind": "resume", "data": {"site0": {"name": private}}})
    rejects(ValueError, api, "link", {"kind": "family", "data": dict(snapshot, size=private)})

print("Access before I/O, rollback, read-only queries, price errors and sharing scope PASS")
