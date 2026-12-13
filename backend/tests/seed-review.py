"""Insert one entirely synthetic staff case directly in an isolated test DB."""
import os
from pathlib import Path
import sys
from uuid import uuid4

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
if os.environ.get("REVIEW_ONLY") != "1" or not os.getenv("QUOTE_DATA"):
    raise RuntimeError("Set REVIEW_ONLY=1 and QUOTE_DATA to an isolated test directory")
if Path(os.environ["QUOTE_DATA"]).resolve() == (Path.home() / ".saalgu-estimate-demo").resolve():
    raise RuntimeError("Use a temporary directory")

from move_estimate.quotes import prepare_estimate
from move_estimate.storage import write_session
from move_estimate.validation import json_dump

empty_inventory = sys.argv[1:] == ["--empty-inventory"]
case_id = ("demo-parity-" if empty_inventory else "demo-check-") + uuid4().hex
sample = prepare_estimate(dict(
    size="11~20평", type="포장이사", date="2099-04-22", staff="필요 없어요",
    a0="가상길 11", a1="새가상길 22", f0="4층", f1="지하 2층",
    way0="엘리베이터", way1="상담 후 결정", verified1=True,
    largeItemStatus="목록이 전부예요", looseItemStatus="없어요",
    inventory=[] if empty_inventory else [dict(name="세탁기", sizeOnly="8kg", count=1),
               dict(name="책상", description="책상(1600)", count=1, selfDisassembly=True)],
))
record = dict(sample.record, quote=sample.quote, name="살구 예시", phone="01000000000")
with write_session() as (db, now):
    db.execute(
        "INSERT INTO requests(id,created,expires,payload,reviewed) VALUES(?,?,?,?,?)",
        (case_id, now, now + 1800, json_dump(record), json_dump(["출발지 직접 입력 주소 확인"])),
    )
print(case_id)
