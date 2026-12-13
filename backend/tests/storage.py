import os, tempfile, sys, time, sqlite3
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
with tempfile.TemporaryDirectory() as folder:
    os.environ["QUOTE_DATA"] = folder
    # A pre-review database must retain the original submission and status.
    with sqlite3.connect(Path(folder) / "quotes.sqlite3") as db:
        db.execute(
            "CREATE TABLE requests(id TEXT PRIMARY KEY, created INTEGER, expires INTEGER, payload TEXT NOT NULL, status TEXT DEFAULT '대기', edit_hash TEXT)"
        )
        db.execute(
            "INSERT INTO requests VALUES('legacy',0,?,?,'상담 중',NULL)",
            (
                int(time.time()) + 86400,
                '{"type":"일반이사","size":"용달(작은 짐)","helpers0":"1명","helpers1":"1명","requestNote":"원본"}',
            ),
        )
    from move_estimate import application as s
    from move_estimate.config import ADMIN

    legacy = dict(key=ADMIN, id="legacy")
    summary = s.api("staff", dict(key=ADMIN))[0]
    assert (
        summary["status"] == "상담 중"
        and summary["plan"]["helpers0"] == "1명"
        and "원본" not in str(summary)
    )
    assert s.api("staff", legacy)["reviewed"] == []
    review = dict(legacy, item="도착지 주소와 건물 조건", checked=True)
    try:
        s.api("review", dict(review, key="wrong"))
        raise AssertionError
    except PermissionError:
        pass
    for _ in range(2):
        assert s.api("review", review) == [review["item"]]
    s.api("review", dict(review, item="이사 날짜"))
    assert s.api("review", dict(review, checked=False)) == ["이사 날짜"]
    saved = s.api("staff", legacy)
    assert saved["requestNote"] == "원본" and saved["reviewed"] == ["이사 날짜"]
    s.api("remove", legacy)

    def link(k="resume"):
        return s.api(
            "link",
            dict(
                kind=k,
                data=dict(
                    name="hidden",
                    phone="hidden",
                    contactTime="hidden",
                    photos=["hidden"],
                    a0="private",
                    size="test",
                    date="",
                    service="",
                    quote=s.api("preview", {"conditions": {"size": "11~20평"}})["quote"],
                ),
            ),
        )

    v = link()
    assert not {"phone", "contactTime"} & s.api("read", v)["data"].keys()
    assert s.api("read", v)["denied"]
    v = link("family")
    assert set(s.api("read", v)["data"]) == {"quote", "service", "date", "size"}
    with patch("time.time", return_value=time.time() + 86401):
        assert s.api("read", v)["denied"]
    v = link()
    for i in range(8):
        assert s.api("read", dict(token=v["token"], pin="invalid"))["denied"]
    assert s.api("read", v)["denied"]
    v = link()
    s.api("revoke", v)
    assert s.api("read", v)["denied"]
    try:
        s.api("staff", {"key": "wrong"})
        raise AssertionError
    except PermissionError:
        pass
    r = dict(
        name="test",
        phone="01000000000",
        consents=dict(contact=True, partner=True),
        quote=dict(low=2),
        photos=["no"],
        photoConsent=False,
    )
    try:
        s.api("submit", dict(id="a" * 32, record=r))
        raise AssertionError
    except ValueError:
        pass
    r["photos"] = []
    for i in range(2):
        s.api("submit", dict(id="a" * 32, record=r))
    assert len(s.api("staff", dict(key=ADMIN))) == 1
    owner = dict(id="b" * 32, editKey="c" * 36)
    for call in (True, False):
        for phone in (
            "0101234567",
            "01112345678",
            "010123456789",
            "0101234abcd",
            "010１２３４５６７８",
        ):
            try:
                s.api("submit", dict(owner, record=dict(r, call=call, phone=phone)))
                raise AssertionError
            except ValueError:
                pass
    result = s.api(
        "submit",
        dict(
            owner,
            record=dict(
                r, phone="010-0000-0000", requestNote="memo", demoVerified=True
            ),
        ),
    )
    assert result["phone"] == "01000000000"
    change = dict(owner, phone="010 0000 0001")
    for bad in (
        dict(change, id=result["receipt"]),
        dict(change, editKey=""),
        dict(change, editKey="d" * 36),
    ):
        try:
            s.api("correct-phone", bad)
            raise AssertionError
        except PermissionError:
            pass
    try:
        s.api("submit", dict(owner, editKey="d" * 36, record=r))
        raise AssertionError
    except PermissionError:
        pass
    try:
        s.api("correct-phone", dict(change, phone="01112345678"))
        raise AssertionError
    except ValueError:
        pass
    s.api("correct-phone", change)
    saved = s.api("staff", dict(key=ADMIN, id=owner["id"]))
    assert (
        saved["phone"] == "01000000001"
        and not saved["demoVerified"]
        and saved["requestNote"] == "memo"
    )
    assert "editKey" not in saved
    with patch("time.time", return_value=time.time() + 31 * 86400):
        assert s.api("staff", dict(key=ADMIN)) == []
        try:
            s.api("correct-phone", change)
            raise AssertionError
        except PermissionError:
            pass
    print("access, expiry, revocation, photo consent, duplicate and retention PASS")
