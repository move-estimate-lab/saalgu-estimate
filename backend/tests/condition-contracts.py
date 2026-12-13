"""Compare effective conditions, privacy boundaries and rejection semantics, not just totals."""
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
from unittest.mock import patch
from uuid import uuid4

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root))


def domain(record, edits=""):
    code = """
        import fs from 'node:fs';
        import {prepareEstimate, estimateConditions, replaceStreet, setManualFloor, setTransportMethod,
            confirmFloorConditions, confirmTransportConditions} from './quote/estimate-record.mjs';
        import {applyQuestionScope} from './quote/selection.mjs';
        const row = JSON.parse(fs.readFileSync(0,'utf8'));
    """ + edits + """
        console.log(JSON.stringify(estimateConditions(prepareEstimate(row))));
    """
    result = subprocess.run(["node", "--input-type=module", "-e", code], cwd=root,
                            input=json.dumps(record), text=True, capture_output=True, check=True)
    return json.loads(result.stdout)


def effective(response):
    revision = response["consultation"]
    record = original_fields(response)
    record.update(revision["changes"])
    for key in revision["removed"]:
        del record[key]
    return record


def original_fields(response):
    return {key: value for key, value in response.items() if key not in ("consultation","reviewed","quote","status")}


def reject(action, payload):
    try:
        api(action, payload)
    except (ValueError, TypeError):
        return
    raise AssertionError(f"{action}: invalid conditions accepted")


with tempfile.TemporaryDirectory() as data:
    os.environ['QUOTE_DATA'] = data
    from move_estimate.application import api
    from move_estimate.config import ADMIN
    from move_estimate import quotes
    from move_estimate.dto.estimate import read_conditions

    # A saved answer may include a partial observation, never made-up box equivalents.
    for detail in (dict(packed=0,toPack=0),dict(packed=4),dict(packed=2,wardrobe=3,shelves=4)):
        assert read_conditions(dict(looseBreakdown=detail), strict=True)['looseBreakdown'] == detail
    for detail in ([],{},dict(packed=True),dict(bedding=0),dict(shelves=-2),dict(drawers=2.5),
                   dict(toPack=2,wardrobe=2),dict(packed=2**53-1,toPack=1),dict(private=2)):
        try:
            read_conditions(dict(looseBreakdown=detail), strict=True)
        except ValueError:
            continue
        raise AssertionError("invalid or ambiguous measurement accepted")
    contact = dict(name="private name", phone="01000000000", consents=dict(contact=True,partner=True))
    envelope = dict(id=str(uuid4()), editKey=str(uuid4()))
    staff = dict(id=envelope['id'], key=ADMIN)
    source = dict(size="11~20평", type="일반이사", a0="마포구청", a1="강남구청", f0="2",
                  way0="계단", n0="sensitive stairs", helpers0="1명", detail0="private unit", block0="101동",
                  f1="1", way1="계단 없이 운반", evidence0={"lift":"building"}, recordAsOf0="2026-11",
                  requests=["private request tag"], requestNote="private note", cargo="  private cargo  ",
                  distance=dict(from_="ignored", to="강남구청", km=10, source="manual"),
                  inventory=[dict(name="기타",description="private item",count=2,install=True)])
    source["distance"]["from"] = "마포구청"
    del source["distance"]["from_"]
    with patch.object(quotes, '_run', wraps=quotes._run) as seen:
        receipt = api('submit', dict(envelope,record={**source,**contact}))
        original = api('staff', staff)
        assert original_fields(original) == {**contact, **domain(source)}
        encoded = json.dumps(seen.call_args.args, ensure_ascii=False)
        for private in ("private", "01000000000", "101동", "sensitive stairs"):
            assert private not in encoded
        assert receipt["quote"] == api("preview", {"conditions":source})["quote"]

    for invalid in [dict(looseBoxCount=0),dict(looseBoxCount=-2),dict(looseBoxCount=True),dict(looseBoxCount=2.5),dict(date="2031-02-29"),dict(type="보관이사",date="2031-06-10",pickupDate="2031-06-09"),
                    dict(inventory=[dict(name='책상',count=200)]),dict(inventory=[dict(name='책상',count=True)]),
                    dict(inventory=[dict(name='책상',count=1,install='true')]),
                    dict(inventory=[dict(name='책상',count=1,description='a'*501)]),dict(requestNote='b'*2001),
                    dict(pickupTime='x'*61),dict(f0='1000층'),dict(way1='알 수 없는 장비'),dict(requests=['c'*501])]:
        proposed={**source,**invalid}
        reject('preview',dict(conditions=proposed))
        reject('submit',dict(id=str(uuid4()),record={**proposed,**contact}))
        reject('answer',dict(staff,revision=0,conditions=proposed))
        if all(k not in ('requests',) for k in invalid):
            reject('answer',dict(staff,revision=0,answers=[
                dict(item=k,field=k,value=v) for k,v in invalid.items()]))
    assert not api('staff',staff)['consultation'].get('revision')
    assert len(api('staff',{'key':ADMIN})) == 1

    # A different street clears the previous building, floor, helpers, transport and distance;
    # explicit new floor and method in the same old-format batch apply to the new street.
    changes=[('way0','엘리베이터'),('f0','5'),('a0','송파구청'),('type','포장이사')]
    update=dict(staff,revision=0,answers=[dict(item=k,field=k,value=v) for k,v in changes])
    revised=api('answer',update)
    expected=domain(original_fields(original), """
        applyQuestionScope(row,'포장이사',{serviceOnly:true});
        replaceStreet(row,0,'송파구청');
        setManualFloor(row,0,'5'); confirmFloorConditions(row,0);
        setTransportMethod(row,0,'엘리베이터'); confirmTransportConditions(row,0);
    """)
    assert effective(revised) == {**contact, **expected}, (effective(revised), expected)
    assert 'distance' not in expected and 'n0' not in expected and expected['staff']=='필요해요'
    assert all(key not in expected for key in ['block0','detail0','helpers0','recordAsOf0'])
    assert api('answer',update) == {'conflict':True}
    assert original_fields(api('staff',staff)) == original_fields(original)

    # The submitted revision remains separately readable after later snapshots and note-only calls.
    checked = read_conditions(expected)
    checked['check0']='층수 변경'
    checked['requestNote']='keep this private note'
    checked['type']='보관이사'
    checked['storagePacking']='포장이사'
    e2=api('answer',dict(staff,revision=1,conditions=checked))
    assert effective(e2) == {**contact, **domain(checked)}
    note=dict(item='통화',field='note',value='익일 재연락')
    e3=api('answer',dict(staff,revision=2,answers=[note]))
    assert effective(e3)==effective(e2) and e3['consultation']['answers']['통화']['value']==note['value']
    e4=api('answer',dict(staff,revision=3,item='운반',field='way0',value='계단'))
    assert 'check0' not in effective(e4) and effective(e4)['way0'] == '계단'
    assert original_fields(e4) == original_fields(original)
    checked.update(type="일반이사", check0="층수 변경", way0="계단", f0="3")
    before_floor = api("answer", dict(staff, revision=4, conditions=checked))
    after_floor = api("answer", dict(staff, revision=5, field="f0", item="층수", value="4"))
    assert effective(after_floor) == {**contact, **domain(effective(before_floor), """
        setManualFloor(row,0,'4'); confirmFloorConditions(row,0);
    """)}
    assert effective(after_floor)['way0'] == '계단' and 'check0' not in effective(after_floor)

    assert api("preview", {"conditions": dict(source, date="2019-01-07")})["quote"]
    reject("submit", dict(id=str(uuid4()),record={**source, **contact, "date":"2019-01-07"}))
    reject("answer", dict(staff,revision=6,field="date",item="새 이사일",value="2019-01-07"))
    reject("answer", dict(staff,revision=6,conditions=dict(checked,date="2019-01-07")))
    # Existing quotes from before pickup-time length validation keep their unchanged answer.
    from contextlib import closing
    from move_estimate.storage import db
    from move_estimate.validation import json_dump
    old = dict(contact, size="용달(작은 짐)", type="단순 운송", date="2020-01-07",
               pickupTime="x"*80, quote=dict(quotedOn="2020-01-07"))
    with closing(db()) as connection, connection:
        connection.execute("UPDATE requests SET payload=?, consultation='{}' WHERE id=?",
                           (json_dump(old),envelope['id']))
    untouched = api("answer", dict(staff,revision=0,answers=[note]))
    assert effective(untouched)["pickupTime"] == old['pickupTime']
    keep = api("answer", dict(staff,revision=1,conditions=read_conditions(old, previous=old)))
    assert effective(keep)["pickupTime"] == old['pickupTime']
    reject("answer",dict(staff,revision=2,field="pickupTime",item="수령 시간",value="y"*61))
    assert api('staff',staff)['consultation']['revision'] == 2
print('Shared quote preparation, customer and staff validation, legacy edits, privacy and revisions PASS')
