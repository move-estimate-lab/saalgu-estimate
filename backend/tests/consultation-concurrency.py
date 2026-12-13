"""Use a disposable database and a stalled calculation, without a listening HTTP server."""
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
import os
from pathlib import Path
import sys
import tempfile
from threading import Event
import time
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory() as folder:
    os.environ["QUOTE_DATA"] = folder
    from move_estimate.application import api
    from move_estimate.config import ADMIN
    from move_estimate.dto.submission import parse_submission
    from move_estimate.quotes import prepare_estimate
    from move_estimate.repositories import requests
    from move_estimate.storage import db
    from move_estimate.validation import json_dump

    case_id = "sample" * 6
    customer = dict(name="예시", phone="01000000000", consents=dict(contact=True, partner=True),
                    size="11~20평", type="포장이사", staff="필요해요",
                    looseItemStatus="있어요", looseBoxCount=4)
    command = parse_submission(dict(id=case_id, record=dict(customer, quote={"low": 1},
                               questions=["old"], categories={}, consultation={"revision": 9}, other=True)))
    assert command.record == customer
    with closing(db()) as connection, connection:
        now = int(time.time())
        requests.insert_if_absent(connection, case_id, now, now+3600, json_dump(customer), None)

    started, release = Event(), Event()
    def recalculate(data, **kwargs):
        if kwargs["conditions"]["looseBoxCount"] == 5:
            started.set()
            assert release.wait(8)
        return prepare_estimate(data, **kwargs)

    staff = dict(id=case_id, key=ADMIN)
    def edit(count):
        return api("answer", dict(staff, revision=0, conditions=dict(size=customer["size"],
            type=customer["type"], staff=customer["staff"], looseItemStatus="있어요",
            looseBoxCount=count)))

    with patch("move_estimate.staff.prepare_estimate", side_effect=recalculate), ThreadPoolExecutor(2) as pool:
        pending = pool.submit(edit, 5)
        try:
            assert started.wait(3)
            status = dict(staff, status="상담 중", returnList=False)
            assert pool.submit(api, "status", status).result(timeout=3) == {"ok": True}
            winner = pool.submit(edit, 7).result(timeout=3)
        finally:
            release.set()
        assert pending.result(timeout=3) == {"conflict": True}
    case = api("staff", staff)
    assert case["status"] == winner["status"] == "상담 중"
    stale = dict(staff, expectedStatus="대기", status="완료", returnList=False)
    assert api("status", stale) == {"status": "상담 중", "conflict": True}
    assert api("staff", staff)["status"] == "상담 중"
    assert case["looseBoxCount"] == 4
    assert case["consultation"] == winner["consultation"]
    assert case["consultation"]["revision"] == 1
    assert case["consultation"]["changes"] == {"looseBoxCount": 7}
    assert api("staff", {"key": ADMIN})[0]["status"] == "상담 중"
print("Original unchanged, no pricing write lock, concurrent edit conflict PASS")
