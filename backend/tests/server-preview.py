"""Verify the running isolated demo server, including authoritative receipts and retry semantics."""

import json
import os
import uuid
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

origin = os.environ["ORIGIN"]
staff_key = Path(os.environ["STAFF_KEY"]).read_text().strip()


def post(route, payload):
    req = Request(
        origin + "/api/" + route,
        data=json.dumps(payload).encode(),
        headers={
            "Content-Type": "application/json",
            "Origin": origin,
        },
    )
    with urlopen(req) as res:
        return json.load(res)


base = {
    "size": "11~20평",
    "type": "포장이사",
    "staff": "필요해요",
    "a0": "서울 강남구",
    "a1": "경기 성남시",
    "f0": "5",
    "way0": "계단",
    "f1": "2",
    "way1": "엘리베이터",
    "inventory": [{"name": "냉장고", "count": 2}],
    "date": "2030-01-07",
}
for conditions in [
    base,
    dict(base, type="보관이사", storagePacking="반포장이사", storagePeriod="2주"),
    dict(base, size="용달(작은 짐)", type="일반이사", helpers0="없음", helpers1="1명"),
    dict(base, type="상담 후 결정"),
]:
    quote = post("preview", {"conditions": conditions})["quote"]
    assert quote["high"] >= quote["low"] > 0
    record = dict(
        conditions,
        name="견적 검증",
        phone="01000000000",
        consents={"partner": True, "contact": True},
        quote={"low": 1, "high": 1, "lines": []},
    )
    payload = {"id": str(uuid.uuid4()), "editKey": str(uuid.uuid4()), "record": record}
    saved = post("submit", payload)
    assert saved["quote"] == quote
    staff = {"id": payload["id"], "key": staff_key}
    assert post("staff", staff)["quote"] == quote
    assert (
        post("submit", dict(payload, record=dict(record, inventory=[])))["quote"]
        == quote
    )
    post("remove", staff)

try:
    post(
        "preview", {"conditions": dict(base, inventory=[{"name": "침대", "count": -1}])}
    )
except HTTPError as err:
    assert err.code == 400
else:
    raise AssertionError("invalid quantity accepted")
print("Four current, stored and replayed quotes match; invalid quantity rejected.")
