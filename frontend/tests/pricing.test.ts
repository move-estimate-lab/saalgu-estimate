import { reviewPlanDescription } from '../src/entities/estimate/services/plan-description';
import { packingOptions } from '../src/features/quote/services/comparison';
import assert from 'node:assert/strict';
import { test } from 'vitest';
import {
  groundCarry, truck,
  priceEstimate as estimate,
  serviceOption,
  storageFee,
} from '@move-estimate-lab/quote-domain';
import { refreshChanges } from '@move-estimate-lab/quote-domain/estimate-record';
import { floorTransport } from '../src/entities/address/model/place.js';
import { submission } from '../src/features/consultation/adapter/submission.js';
import { issues } from '../src/entities/estimate/services/follow-up';
import { portable } from '../src/features/draft/adapter/portable';
import { staffPriceHint } from '../src/features/plan/price-labels.js';

test('pricing', () => {
  const x = {
    size: '11~20평',
    type: '포장이사',
    staff: '필요 없어요',
    date: '2030-01-07',
    a0: 'A',
    a1: 'B',
    way0: '엘리베이터',
    f0: '5',
    way1: '계단',
    f1: '3',
  };
  for (const f1 of ['1', '1층', '지상 1층']) {
    const ground = { ...x, f1, way1: groundCarry };
    assert(floorTransport(ground, 1).some((c) => c.method === groundCarry));
    const quote = estimate(ground);
    assert.equal(quote.low, 90);
    assert.equal(quote.high, 112);
    assert(!quote.pendingCosts.includes('운반'));
    assert.equal(submission(ground).way1, groundCarry);
  }
  for (const f1 of ['11', '지하 1층', 'B1', '반지하', '단층', '미정', '']) {
    const changed = { ...x, f1, way1: groundCarry, equipmentOnly1: true };
    assert(!floorTransport(changed, 1).some((c) => c.method === groundCarry));
    assert.equal(submission(changed).way1, undefined);
    refreshChanges(changed, 1);
    assert.equal(changed.way1, undefined);
    assert.equal(changed.equipmentOnly1, undefined);
    assert(estimate(changed).pendingCosts.includes('운반'));
  }
  const entranceSteps = { ...x, f1: '1', way1: '계단' };
  assert(estimate(entranceSteps).missing.some((v) => v.includes('1층 계단')));
  assert(issues(entranceSteps)['확인 필요'].some((v) => v.includes('1층 계단')));
  assert(!estimate(entranceSteps).lines.some((v) => v.label.includes('도착지 계단')));
  const baseQuote = estimate(x);
  assert.equal(baseQuote.low, 94);
  assert.deepEqual([...baseQuote.pendingCosts], ['짐', '거리']);
  assert.deepEqual(
    [
      ...estimate({
        ...x,
        distance: { from: 'A', to: 'B', km: 8 },
        inventory: [{ name: '의자', count: 1 }],
      }).pendingCosts,
    ],
    [],
  );
  assert.equal(estimate({ ...x, date: '2030-01-12' }).low, 102);
  assert.equal(estimate({ ...x, way1: '사다리차' }).low, 102);
  const far = { ...x, distance: { from: 'A', to: 'B', km: 27 } };
  assert.equal(estimate(far).low, 98);
  assert.equal(estimate({ ...far, a1: 'C' }).low, 94);
  assert.equal(estimate({ ...far, pending: true }).low, 90);
  assert.equal(estimate({ ...x, type: '단순 운송' }).low, 16);
  assert.equal(estimate({ ...x, type: '보관이사', pickupDate: '2030-01-10' }).low, 122);
  assert.equal(estimate({ ...x, inventory: [{ name: '냉장고', count: 2 }] }).low, 102);
  assert.equal(estimate({ ...x, cargo: '냉장고 2개' }).low, 94);
  assert.ok(estimate({ ...x, date: '' }).missing.some((t) => t.includes('날짜')));
  assert(
    !('phone' in portable({ ...x, phone: '010', name: 'test', photos: ['x'], photoConsent: true })),
  );
  assert.equal(serviceOption(x, '일반이사').low, 52);
  assert.equal(x.type, '포장이사');
  const stored = { ...x, type: '보관이사', storagePeriod: '약 2주' };
  assert.ok(estimate(stored).pendingCosts.includes('포장'));
  const packedStorage = estimate({ ...stored, storagePacking: '포장이사' });
  assert.ok(!packedStorage.pendingCosts.includes('포장'));
  assert.equal(packedStorage.low, estimate(stored).low + 42);
  assert.equal(packedStorage.high, estimate(stored).high + 71);
  assert.ok(!estimate({ ...stored, storagePacking: '일반이사' }).pendingCosts.includes('포장'));
  assert.match(staffPriceHint('필요해요', x), /106~136만 원/);
  assert.match(staffPriceHint('필요 없어요', { ...x, staff: '필요해요' }), /94~118만 원/);
  assert.equal(storageFee(stored).low, 28);
  assert.equal(storageFee(stored).high, 42);
  assert.equal(estimate({ ...stored, storagePeriod: '4주' }).low - estimate(stored).low, 28);
  assert.equal(storageFee({ ...stored, storagePeriod: '한 달' }).low, 60);
  assert.equal(storageFee({ ...stored, storagePeriod: '2~4주' }), null);
  assert.equal(storageFee({ ...stored, pickupDate: '2030-01-10' }).low, 6);
  assert.equal(storageFee({ ...stored, pickupDate: '2030-01-06' }), null);
  assert.equal(estimate({ ...stored, type: '일반이사' }).low, 52);
  console.log('pricing PASS');
});

test('보관 포함 포장 견적표와 비교 첫 행에 같은 주방 옵션을 표시한다', () => {
  const data = { size: '11~20평', type: '보관이사', storagePacking: '포장이사', storageKitchen: '필요 없어요' };
  assert.ok(reviewPlanDescription(data).extra.includes('주방 짐·옷 · 직접 포장'));
  const [current, alternative] = packingOptions(data, estimate);
  assert.equal(current.active, true);
  assert.equal(current.staff, data.storageKitchen);
  assert.equal(alternative.active, false);
  assert.ok(alternative.quote.low > current.quote.low);
});

test('방식 미정 견적에는 모든 선택지에서 아직 반영하지 못한 추가비만 표시한다', () => {
  const uncertain = { size: truck, type: '상담 후 결정' };
  const van = estimate(uncertain);
  assert(van.rangeOnly && van.pendingCosts.includes('짐') && van.pendingCosts.includes('날짜'));
  assert(!van.pendingCosts.includes('운반') && !van.pendingCosts.includes('인력'));
  const house = estimate({ ...uncertain, size: '11~20평' });
  assert(house.pendingCosts.includes('운반'));
  const updated = estimate({ ...uncertain, inventory: [{ name: '책상', count: 1 }], date: '2030-01-07' });
  assert(!updated.pendingCosts.includes('날짜') && !updated.pendingCosts.includes('짐'));
  assert.deepEqual(updated.pendingCosts, ['거리']);
});
