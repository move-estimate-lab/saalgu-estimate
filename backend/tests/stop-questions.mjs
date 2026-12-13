// Shared browser/worker policy. No database, account or HTTP calls.
import assert from 'node:assert/strict';
import { helpAvailable, truck } from '../quote/index.mjs';
import { validateConditions, InvalidConditions } from '../quote/validate.mjs';
import {
  dialConditions,
  prepareEstimate,
  replaceStreet,
  setTransportMethod,
  stopChoices,
  stopNumbers,
} from '../quote/estimate-record.mjs';
import review from '../quote/review-fields.json' with { type: 'json' };

for (const field of stopChoices.fields) {
  // A reviewed answer cannot remain checked if that same answer changes.
  assert(review.stop[field]?.includes(field), field);
  for (const index of stopNumbers) {
    for (const option of stopChoices.options(field)) validateConditions({ [field + index]: option });
    for (const invalid of ['unrecognized-option', 1, [], {}])
      assert.throws(() => validateConditions({ [field + index]: invalid }), InvalidConditions);
  }
}

const home = { size: '11~20평', type: '일반이사', a0: '가상로 11', a1: '가상로 22', way0: '계단', way1: '계단' };
const decide = (record, index, value, intent) =>
  stopChoices.choose(record, { field: 'helpers', index, value, intent });
assert(!decide(home, 2, '1명'));
assert(!decide(home, 1, 'invalid'));
assert(!('helpers1' in home));
assert.equal(stopChoices.next(home, 0), 'helpers');
assert(decide(home, 0, '미정'));
assert.equal(stopChoices.next(home, 0), undefined);
assert.deepEqual(stopChoices.review(home, 0, 'helpers'), { subject: 'helpers', status: 'unknown' });
assert(decide(home, 1, '없음'));
assert.equal(stopChoices.review(home, 1, 'helpers'), undefined);
assert.equal(dialConditions(home).helpers1, '없음');
assert(decide(home, 0, ' 1명 '));
assert.equal(prepareEstimate(home).helpers0, '1명');
const inactive = { ...home, type: '포장이사' };
setTransportMethod(inactive, 0, '계단');
assert.equal(inactive.helpers0, '1명');
assert.equal(dialConditions(inactive).helpers0, undefined);
assert.equal(stopChoices.review(inactive, 0, 'helpers'), undefined);
assert(!decide(inactive, 0, '미정', 'edit'));

const van = { ...home, size: truck, helpers0: helpAvailable, way0: '상담 후 결정' };
assert(!stopChoices.available(van, 0, 'helpers'));
assert(stopChoices.available(van, 0, 'helpers', 'edit'));
assert(!decide(van, 0, '2명 이상'));
assert.equal(stopChoices.review(van, 0, 'helpers').subject, 'helperCount');
assert(decide(van, 0, '2명 이상', 'edit'));
replaceStreet(van, 0, '새가상로 12');
assert.equal(van.helpers0, '2명 이상');
assert.equal(van.helpers1, '없음');
assert.equal(stopChoices.review(van, 0, 'helpers'), undefined);
console.log('PASS stop choice contract, inactive drafts, edit ownership and two-stop van answers');
