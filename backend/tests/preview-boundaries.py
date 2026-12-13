"""Contract checks using the local worker and pure projections, with no intake or link issued."""
from copy import deepcopy
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from move_estimate.contracts import ESTIMATE, STOP_NUMBERS
from move_estimate.dto.estimate import read_conditions
from move_estimate.dto.handoff import read_handoff
from move_estimate.dto.pricing import read_evaluation, pricing_facts
from move_estimate.dto.sharing import shared_fields
from move_estimate.dto.submission import parse_submission
from move_estimate.quotes import calculate, prepare_estimate
from move_estimate.services.consultation import revision, working_record
from move_estimate.services.intake import validate_consents
from move_estimate.services.sharing import link_policy


def rejects(error, fn, *args):
    try:
        fn(*args)
    except error:
        return
    raise AssertionError(f"expected {error.__name__}")


def check_landing():
    base = dict(size="11~20평", type="포장이사", a0="가상로 1", a1="가상로 2", f1="4", way1="엘리베이터")
    for floor in ("옥탑방", "지층", "단층", "반지하", "2.5층", "지하 1.5"):
        draft = dict(base, f0=floor, way0="계단")
        q = calculate(draft)
        assert q["pendingCarryStops"] == [0]
        assert all(0 <= line["low"] <= line["high"] for line in q["lines"])
        assert not any(line.get("stop") == 0 for line in q["lines"])
        assert "fixedAmount" not in q
        assert prepare_estimate(draft).record["f0"] == floor
    assert prepare_estimate(dict(base, f0="2.5층")).record["levelInfo0"]["level"] == 2.5
    assert calculate(dict(base, f0="2.5", way0="스카이차"))["pendingCarryStops"] == [0]
    assert not calculate(dict(base, f0="2.5", way0="엘리베이터")).get("pendingCarryStops")
    rejects(ValueError, calculate, dict(base, f0="2.4", way0="계단"))


def check_charges():
    base = dict(size="11~20평", type="포장이사", date="2099-04-30",
                a0="가상로 1", a1="가상로 2", way0="사다리차", way1="상담 후 결정")
    q = calculate(base)
    assert q["pendingCarryStops"] == [0, 1]
    assert [line["stop"] for line in q["lines"] if line["kind"] == "carry"] == [0]
    updated = calculate(dict(base, f0="6층"))
    assert updated["pendingCarryStops"] == [1]
    assert updated["low"] == q["low"] + 1
    complete = calculate(dict(base, f0="6층", f1="지하 2층", way1="계단"))
    assert "pendingCarryStops" not in complete and "운반" not in complete["pendingCosts"]
    assert [line["stop"] for line in complete["lines"] if line["kind"] == "carry"] == [0, 1]
    snapshot = dict(base, service="포장이사", quote=deepcopy(q))
    snapshot["quote"]["lines"][0]["private"] = {"name": "excluded"}
    shared = shared_fields("family", snapshot)
    assert shared["quote"] == q and "a0" not in shared
    assert shared_fields("family", shared) == shared
    legacy = deepcopy(shared)
    legacy["quote"].pop("pendingCarryStops")
    for line in legacy["quote"]["lines"]:
        line.pop("kind")
        line.pop("stop", None)
    assert shared_fields("family", legacy) == legacy
    for wrong in ([0, 0], [False], [2], [dict(private=True)], "1"):
        malformed = dict(q, pendingCarryStops=wrong)
        rejects(ValueError, shared_fields, "family", dict(snapshot, quote=malformed))
        rejects(RuntimeError, read_evaluation, dict(quote=malformed, values={}, removed=[]))
    for patch in ({"high": q["high"]+1}, {"low": -1}, {"low": True}, {"lines": []},
                  {"pendingCarryStops": []}, {"fixedAmount": q["low"]},
                  {"lines": [dict(line, stop=True) for line in q["lines"]]}):
        rejects(RuntimeError, read_evaluation, dict(quote=dict(q, **patch), values={}, removed=[]))
        rejects(ValueError, shared_fields, "family", dict(snapshot, quote=dict(q, **patch)))
    for patch in (dict(values={"phone": "not editable"}, removed=[]), dict(values={}, removed=["name"]),
                  dict(values={"date": "2099-01-01"}, removed=["date"])):
        rejects(RuntimeError, read_evaluation, dict(quote=q, **patch))
    comparison = calculate({"size": "11~20평"})
    assert comparison["rangeOnly"]
    assert shared_fields("family", dict(snapshot, quote=comparison))["quote"] == comparison
    for patch in ({"low": comparison["low"] + 1}, {"lines": q["lines"]}, {"rangeOnly": 1}):
        bad = dict(comparison, **patch)
        rejects(RuntimeError, read_evaluation, dict(quote=bad, removed=[], values={}))
        rejects(ValueError, shared_fields, "family", dict(snapshot, quote=bad))
    rejects(RuntimeError, read_evaluation, dict(quote=dict(comparison, options=[]), values={}, removed=[]))
    assert link_policy("resume").single_use and link_policy("resume").lifetime_seconds == 1800
    assert not link_policy("family").single_use and link_policy("family").lifetime_seconds == 86400


def check_edit_scope():
    item = dict(name="세탁기", count=1, description="워시타워", selfDisassembly=True, installationStatus="unsure")
    for size, plan in (("11~20평", "포장이사"), ("용달(작은 짐)", "일반이사")):
        data = dict(size=size, type="보관이사", storagePacking=plan, date="2099-04-23",
                    pickupDate="2099-04-26", pickupTime="오전 8시", deliveryTime="오후 2시",
                    a0="가상로 1", a1="가상로 2", f0="6층", f1="3층",
                    way0="엘리베이터", way1="상담 후 결정", inventory=[item])
        before = prepare_estimate(data)
        original = dict(before.record, name="비공개 고객", phone="01000000000", quote=before.quote)
        after = dict(data, way1="계단", inventory=[dict(item, installationStatus="none")])
        handoff = read_handoff(dict(conditions=after, consent=True))
        assert handoff == after
        edited = prepare_estimate(original, conditions=after, stored=True)
        assert edited.quote == calculate(handoff)
        assert "운반" not in edited.quote["pendingCosts"] and "분해·설치" not in edited.quote["pendingCosts"]
        delta = revision(original, edited, {}, 2)
        combined = working_record(original, delta)
        assert delta["revision"] == 3 and delta["quote"] == edited.quote
        assert set(delta["changes"]) == {"way1", "inventory"} and not delta["removed"]
        assert combined["pickupTime"] == data["pickupTime"] and combined["deliveryTime"] == data["deliveryTime"]
        assert original["inventory"] == [item] and original["way1"] != combined["way1"]
        assert original["name"] not in str(delta) and original["phone"] not in str(delta)

    for units, status, count in ((dict(packed=0, toPack=0), "없어요", None),
                                 (dict(packed=0), "나중에 확인", None),
                                 (dict(packed=1, toPack=3), "있어요", 4),
                                 (dict(packed=1, wardrobe=3), "있어요", None)):
        draft = dict(size="11~20평", type="포장이사", looseBreakdown=units)
        assert read_handoff(dict(consent=True, conditions=draft)) == draft
        prepared = prepare_estimate(draft)
        assert prepared.record["looseItemStatus"] == status and prepared.record.get("looseBoxCount") == count
        assert prepared.record["looseBreakdown"] == units
        assert pricing_facts(prepared.record)["looseBreakdown"] == units


def check_stop_choices():
    # Check Python's raw transport boundary as well as the local worker.
    for field, answers in ESTIMATE["stopChoices"].items():
        for stop in STOP_NUMBERS:
            key = field + stop
            for value in answers:
                assert read_conditions({key: value}, strict=True) == {key: value}
            for invalid in ("invalid-option", 1, [], {}):
                rejects(ValueError, read_conditions, {key: invalid})
                rejects(ValueError, read_handoff, dict(consent=True, conditions={"size": "11~20평", key: invalid}))
    form = dict(size="11~20평", type="일반이사", a0="가상로 10", way0="계단", helpers0="미정")
    assert prepare_estimate(form).record["helpers0"] == "미정"
    assert "helpers0" not in prepare_estimate(dict(form, type="포장이사")).record


def check_intake_boundary():
    source = dict(id="synthetic-example-only-12345", record=dict(name="예시", phone="01000000000",
                  consents=dict(contact=True, partner=True), photoConsent=False, quote={"fixedAmount": 1}))
    bad = dict(source, record=dict(source["record"], photos=["invalid"]))
    rejects(ValueError, parse_submission, bad)
    valid = dict(source, record=dict(source["record"], photos=["data:image/jpeg;base64,/9j/2Q=="]))
    parsed = parse_submission(valid)
    assert "quote" not in parsed.record
    rejects(ValueError, validate_consents, parsed.record)
    validate_consents(dict(parsed.record, photoConsent=True))


check_landing()
check_charges()
check_edit_scope()
check_stop_choices()
check_intake_boundary()
print("PASS quote identity and sums, private family projection, storage and work parity, stop choices, box evidence and consent")
