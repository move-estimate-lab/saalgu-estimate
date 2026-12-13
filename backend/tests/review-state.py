"""Exercise stale edits and dependent check resets without intake or outbound requests."""
import os
from pathlib import Path
import sys
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

with TemporaryDirectory() as folder:
    os.environ["QUOTE_DATA"] = folder
    from move_estimate.application import api
    from move_estimate.config import ADMIN
    from move_estimate.services.review import retained_checks, update_checklist
    from move_estimate.storage import write_session
    from move_estimate.validation import json_dump

    owner = {"key": ADMIN, "id": "seeded-review-checks"}
    data = dict(size="11~20평", type="포장이사", date="2099-03-05", a0="예시 1", a1="예시 2",
                inventory=[dict(name="세탁기", count=1, sizeOnly="8kg")])
    original = "출발지 직접 입력 주소 확인"
    with write_session() as (db, now):
        db.execute("INSERT INTO requests(id,created,expires,payload,reviewed) VALUES(?,?,?,?,?)",
                   (owner["id"], now, now+600, json_dump(data), json_dump([original])))
    for key in ("@spec/0", "@transport1", "@transport0", "@distance"):
        checks = api("review", dict(owner, item=key, checked=True, revision=0))
        assert key in checks

    more = dict(data, inventory=data["inventory"] + [dict(name="침대", count=1)])
    appended = api("answer", dict(owner, revision=0, conditions=more))
    assert appended["reviewed"] == checks
    changed = api("answer", dict(owner, revision=1, conditions=dict(more, a1="예시 3")))
    assert set(changed["reviewed"]) == {original, "@spec/0", "@transport0"}
    assert "@manualAddress0" not in changed["invalidLegacyChecks"]
    assert api("review", dict(owner, item="@transport1", checked=True, revision=1)) == {"conflict": True}
    assert api("staff", owner) == changed
    revised = api("answer", dict(owner, revision=2, conditions=dict(more, a0="예시 4", a1="예시 3")))
    assert "@manualAddress0" in revised["invalidLegacyChecks"]
    assert "@transport0" not in revised["reviewed"]
    assert "@spec/0" in revised["reviewed"]
    assert retained_checks(["@spec/0"], data, dict(data, inventory=[])) == []
    reordered = dict(more, inventory=list(reversed(more["inventory"])))
    assert retained_checks(["@spec/0"], more, reordered) == ["@spec/1"]
    assert retained_checks(["@spec/1"], reordered, data) == ["@spec/0"]
    washer = data["inventory"][0]
    install = dict(data, inventory=[dict(washer, install=True)])
    assert retained_checks(["@spec/0", "@work/0"], data, install) == ["@spec/0"]
    assert retained_checks(["@spec/0"], data, dict(data, inventory=[dict(washer, sizeOnly="12kg")])) == []
    assert retained_checks(["@spec/0"], data, dict(data, inventory=[washer, washer])) == []
    ac = dict(name="에어컨", description="시스템에어컨", count=1)
    chair = dict(name="의자", count=1)
    mixed = dict(data, inventory=[chair, ac])
    for rows, expected in (
        ([dict(chair, count=3), ac], ["@handling/1"]),
        ([ac], ["@handling/0"]),
        ([ac, chair], ["@handling/0"]),
        ([chair, dict(ac, count=2)], []),
        ([chair, ac, ac], []),
        ([chair, washer], []),
    ):
        assert retained_checks(["@handling/1"], mixed, dict(data, inventory=rows)) == expected
    assert retained_checks(["@separate/0"], mixed, dict(mixed, a1='새 주소')) == ["@separate/0"]
    assert retained_checks(["@separate/0"], mixed, dict(mixed, inventory=[chair])) == []
    for invalid in ("@handling", "@distance/0", "@spec", "@spec/00", "@spec/-2", "@unknown/0"):
        try:
            update_checklist([], invalid, True)
        except ValueError:
            continue
        raise AssertionError("accepted invalid review subject " + invalid)
    assert api("review", dict(owner, item="@spec/0", checked=False, revision=3)) == [original]
    assert api("staff", owner)["a0"] == data["a0"]
    assert api("staff", owner)["reviewed"] == [original]
print("PASS scoped review persistence, old keys, independent stops, changed items and stale reviewer")
