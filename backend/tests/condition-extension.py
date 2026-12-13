"""Prove a data-only extension using throwaway copies of the real readers.

This runs local module functions only. No HTTP service, staff record or form
submission is created. None of the test options ship with the estimate.
"""

import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def amend(path, adjust):
    data = json.loads(path.read_text())
    adjust(data)
    path.write_text(json.dumps(data, ensure_ascii=False))


def extra_fields(data):
    data["stop"]["text"].update(accessHours=["dial"], gateMemo=[])
    data["item"]["flag"]["protectGlass"] = ["dial"]


def extra_family(data):
    data["가구"]["예시진열장"] = [
        {"name": "예시진열장(소)", "canDisassemble": True},
        {"name": "예시진열장(대)", "canDisassemble": True, "canInstall": True},
    ]


# Add a rate to the isolated module without editing the production source,
# assuming a specific line of text, or changing the customer's tariff.
TEST_TARIFF = """
export * from './original-tariff.mjs';
import { tariff as original } from './original-tariff.mjs';
const equipment = original.equipment;
export const tariff = {
  ...original,
  equipment: { ...equipment, base: { ...equipment.base, 예시장비: 17 } },
};
"""

BROWSER = """
import assert from 'node:assert/strict';
import { estimateConditions, dialConditions, replaceStreet, prepareEstimate } from './quote/estimate-record.mjs';
import { itemCatalog, itemWork, needsHandlingQuote, quoteConditions, carryMethods, priceEstimate, tariff } from './quote/index.mjs';
import { validateConditions, InvalidConditions } from './quote/validate.mjs';

const item = { name: '예시진열장', count: 1, protectGlass: true, source: '직접 입력' };
itemCatalog.choose(item, '예시진열장(대)');
assert.equal(itemCatalog.describe(item.name).category, '가구');
assert.deepEqual(itemWork.capabilities(item), {disassembly:true, install:true});
assert.equal(itemWork.destinationWork(item), '조립');
assert(needsHandlingQuote(item));
const data = estimateConditions({
  type:'포장이사', size:'11~20평', a0:'가상로 5', a1:'다른길 8',
  f0:'4층', way0:'예시장비', accessHours0:'오전', accessHours1:'오후', gateMemo0:'미공유', unknown0:'무시',
  inventory: [item], phone:'제외', pictures:['제외'],
});
assert(!('unknown0' in data) && !('phone' in data) && !('pictures' in data));
assert(carryMethods.methods.includes(data.way0));
validateConditions(data);
assert.throws(() => validateConditions({...data, way1:'미등록장비'}), InvalidConditions);
const stopCharge = priceEstimate(data).lines.find(line => line.kind === 'carry' && line.stop === 0);
assert.equal(stopCharge.low,17);
assert.equal(stopCharge.high,17 + tariff.equipment.margin);
const snapshot = { data, dial: dialConditions(data), preview: quoteConditions(data) };
const vehicle = prepareEstimate({...data, type:'단순 운송'});
assert(!('accessHours0' in vehicle) && !('accessHours1' in vehicle));
const changed = structuredClone(data);
replaceStreet(changed, 1, '세번째길 12');
assert(!('accessHours1' in changed));
assert.equal(changed.accessHours0, '오전');
assert.equal(changed.gateMemo0, '미공유');
console.log(JSON.stringify(snapshot));
"""

SERVER = """
import json, sys
from move_estimate.dto.estimate import read_conditions
from move_estimate.dto.handoff import read_handoff
from move_estimate.dto.pricing import pricing_facts
raw = json.load(sys.stdin)
data = read_conditions(raw['data'], strict=True)
assert data == raw['data'] and data['gateMemo0'] == '미공유'
dial = read_handoff(dict(conditions=raw['dial'],consent=True))
assert dial == raw['dial'] and 'gateMemo0' not in dial
assert dial['accessHours0'] == '오전' and dial['accessHours1'] == '오후'
assert dial['inventory'][0]['protectGlass'] and 'source' not in dial['inventory'][0]
for facts in [raw['preview'],pricing_facts(data)]:
    assert facts['way0'] == '예시장비'
    assert not {'accessHours0','accessHours1','gateMemo0'}.intersection(facts)
    assert 'protectGlass' not in facts['inventory'][0]
    assert all(value not in json.dumps(facts,ensure_ascii=False) for value in ['미공유','오전','오후','직접 입력'])
for leak in [dict(dial,gateMemo0='비공개'),dict(dial,inventory=data['inventory'])]:
    try:
        read_handoff(dict(conditions=leak,consent=True))
    except ValueError:
        continue
    raise AssertionError('unapproved fields escaped')
"""


def verify():
    with tempfile.TemporaryDirectory() as folder:
        tmp = Path(folder)
        for package in ("quote", "move_estimate"):
            shutil.copytree(ROOT / package, tmp / package, ignore=shutil.ignore_patterns("__pycache__"))
        amend(tmp / "quote/estimate-fields.json", extra_fields)
        amend(tmp / "quote/catalog.json", extra_family)
        tariff = tmp / "quote/tariff.mjs"
        tariff.rename(tariff.with_name("original-tariff.mjs"))
        tariff.write_text(TEST_TARIFF)
        payload = subprocess.check_output(["node", "--input-type=module", "-e", BROWSER], cwd=tmp)
        subprocess.run([sys.executable, "-B", "-c", SERVER], cwd=tmp, input=payload, check=True)


if __name__ == "__main__":
    verify()
    print("PASS extra stop and item fields, private fields, one-stop reset, catalog-only family, tariff-only equipment")
