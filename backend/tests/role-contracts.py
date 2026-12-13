import ast
import os
import sys
import tempfile
from pathlib import Path
from contextlib import closing

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))
with tempfile.TemporaryDirectory() as folder:
    os.environ["QUOTE_DATA"] = folder
    from move_estimate.application import api
    from move_estimate.config import ADMIN
    from move_estimate.storage import db
    from move_estimate.dto.sharing import shared_fields

    owner = dict(id="s" * 32, editKey="e" * 32)
    record = dict(name="고객", phone="01000000000", consents=dict(partner=True, contact=True))
    for field, invalid in (("consents", dict(partner="false", contact=True)), ("photoConsent", "false"),
                           ("photos", {}), ("name", [])):
        try:
            api("submit", dict(owner, record=dict(record, **{field: invalid})))
        except ValueError:
            continue
        raise AssertionError(field)
    assert api("staff", {"key": ADMIN}) == []
    api("submit", dict(owner, record=record))
    staff = dict(id=owner["id"], key=ADMIN)
    # A staff read must finish while another connection owns the reserved write lock.
    with closing(db()) as writer:
        writer.execute("BEGIN IMMEDIATE")
        assert api("staff", {"key": ADMIN})[0]["id"] == owner["id"]
        assert api("staff", staff)["name"] == "고객"
        writer.rollback()
    assert isinstance(api("status", dict(staff, status="대기")), list)
    assert api("status", dict(staff, status="완료", returnList=False)) == {"ok": True}
    assert api("staff", {"key": ADMIN})[0]["status"] == "완료"
    change = dict(staff, revision=0, item="이사 날짜", field="date", value="2031-05-20")
    try:
        api("answer", dict(change, key="invalid"))
        raise AssertionError("unauthorized answer accepted")
    except PermissionError:
        pass
    updated = api("answer", change)
    assert "date" not in updated and updated["consultation"]["changes"]["date"] == change["value"]
    assert updated["consultation"]["quote"] == api("preview", {"conditions": dict(record, date=change["value"])})["quote"]
    assert api("answer", dict(change, value="2031-05-22")) == {"conflict": True}
    assert api("staff", staff)["consultation"] == updated["consultation"]
    batch = dict(staff, revision=1, answers=[
        {"item":"f0", "field":"f0", "value":"3"},
        {"item":"inventory", "field":"inventory", "value":[{"name":"책상", "count":2}]},
    ])
    try:
        api("answer", dict(batch, answers=batch["answers"]+[{"item":"bad", "field":"unknown", "value":"1"}]))
        raise AssertionError("invalid batch saved")
    except ValueError:
        pass
    assert api("staff",staff)["consultation"]["revision"] == 1
    saved = api("answer", batch)
    assert saved["consultation"]["changes"]["inventory"][0]["count"] == 2
    assert saved["consultation"]["changes"]["f0"] == "3"
    assert "inventory" not in saved and "f0" not in saved
    assert api("answer", batch) == {"conflict": True}
    conditions = {"type":"포장이사","size":"11~20평","f0":"3","block0":"101동","detail0":"502호",
                  "inventory":[{"name":"냉장고","count":2,"source":"직접 입력"}]}
    revision = dict(staff, revision=2, answers=[], conditions=conditions)
    try:
        api("answer", dict(revision, conditions=dict(conditions, name="wrong envelope")))
        raise AssertionError("contact data accepted in quote")
    except ValueError:
        pass
    current = api("answer", revision)
    assert current["consultation"]["changes"]["inventory"] == conditions["inventory"]
    assert current["name"] == record["name"] and "inventory" not in current
    assert api("staff", {"key":ADMIN})[0]["service"] == "포장이사"
    assert api("answer", revision) == {"conflict":True}
    assert api("remove", dict(staff, returnList=False)) == {"ok": True}
    assert "phone" not in shared_fields("resume", record) and "phone" in record

# Pure services and wire adapters must not acquire a database, start a worker, or import orchestration.
for layer in ("services", "dto"):
    for path in (root / "move_estimate" / layer).glob("*.py"):
        for node in ast.walk(ast.parse(path.read_text())):
            names = ([node.module or ""] if isinstance(node, ast.ImportFrom) else
                     [a.name for a in node.names] if isinstance(node, ast.Import) else [])
            for name in names:
                assert not set(name.split(".")) & {"storage", "repositories", "sqlite3", "subprocess", "providers", "application"}, path
print("DTO, staff command compatibility, sharing projection and layer boundaries PASS")
