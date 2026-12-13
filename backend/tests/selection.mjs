import assert from 'node:assert/strict';
import {chooseScope,readSelection,setStorage} from '../quote/selection.mjs';
import {priceEstimate,serviceOption} from '../quote/index.mjs';
for (const type of ['포장이사','반포장이사','일반이사','단순 운송']) {
  const quote={size:'11~20평',type,date:'2030-01-07',staff:'필요 없어요'};
  const base=priceEstimate(quote);
  setStorage(quote,true);
  assert.deepEqual(readSelection(quote),{packing:type,storage:true});
  assert.equal(quote.date,'2030-01-07');
  quote.storagePeriod='10일';
  const preview=serviceOption(quote,'반포장이사');
  const changed=structuredClone(quote);
  chooseScope(changed,'반포장이사');
  assert.deepEqual(priceEstimate(changed),preview);
  assert.equal(changed.storagePeriod,'10일');
  setStorage(quote,false);
  assert.deepEqual(readSelection(quote),{packing:type,storage:false});
  assert.deepEqual(priceEstimate(quote),base);
}

const van={size:'용달(작은 짐)',type:'일반이사',helpers0:'없음',helpers1:'없음'};
const labor = quote => priceEstimate(quote).lines.find(line => line.summary === '운반 인력');
const crew = labor(van);
assert(crew);
setStorage(van,true);
assert.deepEqual(labor(van),crew);
