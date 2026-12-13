import { expect, it } from 'vitest';
import { priceEstimate, quoteConditions, truck } from '@move-estimate-lab/quote-domain';
import { dialConditions, replaceStreet } from '@move-estimate-lab/quote-domain/estimate-record';
import { applyRateScope } from '@move-estimate-lab/quote-domain/selection';
import { inventoryAfterServiceEdit, packingAnswers } from '../src/entities/inventory/model/packing-check';
import { submission } from '../src/features/consultation/adapter/submission';
import { followUpSummary } from '../src/features/consultation/services/customer-questions';
import { deviceDraft } from '../src/features/draft/adapter/device-draft';
import { localPlan } from '../src/features/draft/adapter/portable';
import { savedPlanKey } from '../src/features/draft/services/saved-plan-key';
import { comparedPlans } from '../src/features/library/adapter/comparison';
import { shareEstimates } from '../src/features/library/adapter/share-estimates';
import { stage } from '../src/features/navigation/model/stages';

function snapshot(source, position = undefined) {
  return deviceDraft.archived({ source, price: priceEstimate(source), position });
}

it('운반이 잠시 빠진 견적은 자기 자신과 같고 복원한 뒤 건물을 바꾸면 한쪽 근거만 만료된다', () => {
  const source = {
    size: truck,
    type: '단순 운송',
    a0: '출발로 1',
    a1: '도착로 2',
    detail0: '501호',
    f0: '5',
    way0: '계단',
    n0: '오래된 건물',
    f1: '3',
    way1: '엘리베이터',
    helpers0: '1명',
  };
  const stored = snapshot(source);
  expect(comparedPlans({ data: source, price: stored.price }, stored).same).toBe(true);
  for (const data of [stored.data, submission(source), quoteConditions(source), dialConditions(source)]) {
    for (const field of ['f0', 'f1', 'way0', 'way1', 'n0', 'helpers0'])
      expect(data).not.toHaveProperty(field);
  }
  const resumed = deviceDraft.answers(stored);
  expect(resumed).toMatchObject({ f0: '5', way0: '계단', n0: '오래된 건물', f1: '3', way1: '엘리베이터' });
  replaceStreet(resumed, 0, '새출발로 3');
  applyRateScope(resumed, { type: '일반이사', help: '있음' });
  for (const key of ['f0', 'way0', 'n0', 'detail0']) expect(resumed).not.toHaveProperty(key);
  expect(resumed).toMatchObject({ f1: '3', way1: '엘리베이터' });
});

it('큰 짐이 없다는 답은 집 전체 이사에 남고 잔짐 수는 포장으로 돌아올 때만 다시 적용된다', () => {
  const first = {
    size: '11~20평',
    type: '포장이사',
    largeItemStatus: '목록이 전부예요',
    looseItemStatus: '있어요',
    looseBoxCount: 4,
  };
  const half = { ...first, type: '반포장이사' };
  const saved = snapshot(half);
  expect(packingAnswers(saved.data)).toEqual(['큰 짐 · 없어요']);
  expect(saved.data).not.toHaveProperty('looseBoxCount');
  expect(inventoryAfterServiceEdit(first, saved.data)).toBeNull();
  expect(followUpSummary(saved.data).preparation.join(' ')).not.toMatch(/잔짐|옮길 큰 짐/);
  const packed = { ...deviceDraft.answers(saved), type: first.type };
  expect(inventoryAfterServiceEdit(saved.data, packed)).toBeNull();
  expect(packingAnswers(packed)).toEqual(['큰 짐 · 없어요', '잔짐 · 약 4박스']);
  expect(localPlan({ ...packed, size: truck })).not.toHaveProperty('largeItemStatus');
});

it('서로 다른 미전송 답을 구분하고 가격·상담·공유에는 확정된 조건만 내보낸다', () => {
  const source = { size: truck, a0: '출발로 1', name: '임시 고객', phone: '연락처', photos: ['임의 사진'] };
  const position = { step: stage.destination, chatStreet: '미전송 목적지', data: source, name: source.name };
  const a = snapshot(source, position);
  const b = snapshot(source, { ...position, chatStreet: '다른 동네' });
  expect(savedPlanKey(a)).not.toBe(savedPlanKey(b));
  expect(a.resume).toEqual({ step: stage.destination, chatStreet: position.chatStreet });
  expect(JSON.stringify(a)).not.toMatch(/임시 고객|연락처|임의 사진/);
  const choices = shareEstimates(null, [{ ...a, at: 1, id: 'saved' }]);
  for (const data of [a.data, choices, quoteConditions(source), dialConditions(source)])
    expect(JSON.stringify(data)).not.toMatch(/미전송|다른 동네|임시 고객|임의 사진/);
});
