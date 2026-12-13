import { setScale } from '../src/entities/plan/model/conditions';
import { kitchenPacking } from '../src/entities/plan/model/kitchen-packing';
import { describe, expect, it } from 'vitest';
import { priceEstimate, quoteConditions, truck } from '@move-estimate-lab/quote-domain';
import { applyQuestionScope, setStorage } from '@move-estimate-lab/quote-domain/selection';
import { applyPlanAnswer } from '../src/entities/plan/services/selection';
import { editScopeChoices, householdScope } from '../src/entities/plan/services/edit-scope';
import { chooseVanOption, vanOptions } from '../src/entities/plan/model/van-options';
import { recordMoveDate, recordPickupDate } from '../src/entities/schedule/services/update-move-date';
import {
  captureScheduleDates,
  confirmSchedule,
  scheduleIssue,
} from '../src/entities/schedule/services/schedule-validation';
import { submission } from '../src/features/consultation/adapter/submission';

describe('consultation and customer estimate changes', () => {
  it('keeps explicit kitchen answers on edit and initializes the packing default before adding storage', () => {
    for (const initial of [{ type: '일반이사' }, { type: '포장이사', staff: '필요 없어요' }]) {
      const customer = { ...initial },
        staff = { ...initial };
      applyQuestionScope(customer, '포장이사', { serviceOnly: true });
      applyPlanAnswer(staff, { kind: 'scope', value: '포장이사' }, { serviceOnly: true });
      for (const estimate of [customer, staff]) setStorage(estimate, true);
      expect(submission(staff)).toEqual(submission(customer));
      expect(staff).toMatchObject({ storageKitchen: initial.staff || '필요해요' });
      expect(priceEstimate(quoteConditions(staff))).toEqual(priceEstimate(quoteConditions(customer)));
    }
  });

  it('applies each van assistance preset to both stops from either editor', () => {
    for (const option of vanOptions) {
      const customer = { size: truck, type: '일반이사', helpers0: '1명', helpers1: '없음' };
      const staff = structuredClone(customer);
      chooseVanOption(customer, option);
      applyPlanAnswer(staff, { kind: 'van', value: option.key });
      expect(editScopeChoices(staff).value).toBe(option.title);
      expect(submission(staff)).toEqual(submission(customer));
      expect(priceEstimate(quoteConditions(staff))).toEqual(priceEstimate(quoteConditions(customer)));
    }
  });

  it('exact, deferred and approximate dates replace stale answers while changing only their own date', () => {
    const draft = { type: '보관이사', period: '2월 중순', later: true, pickupDate: '2099-02-15' };
    recordMoveDate(draft, '2099-02-15');
    expect(draft).not.toHaveProperty('period');
    expect(draft).not.toHaveProperty('later');
    const before = captureScheduleDates(draft);
    recordMoveDate(draft, '2099-02-16');
    expect(confirmSchedule(draft, before)).toContain('맡기는 날');
    recordPickupDate(draft, '2099-02-16');
    expect(confirmSchedule(draft, before)).toBe('');
    recordMoveDate(draft, '', true, ' 2월 하순 ');
    expect(draft).toMatchObject({
      date: '',
      dateDeferred: true,
      period: '2월 하순',
      pickupDate: '2099-02-16',
    });
    recordMoveDate(draft, '', true);
    expect(draft).not.toHaveProperty('period');
    recordPickupDate(draft, '', true);
    expect(draft).toMatchObject({ dateDeferred: true, pickupDate: '', pickupDeferred: true });
  });

  it('allows previous saved dates on an untouched case, validates a changed day and ignores inactive storage', () => {
    const old = { type: '보관이사', date: '2020-06-10', pickupDate: '2020-06-12' };
    const before = captureScheduleDates(old);
    expect(confirmSchedule(old, before)).toBe('');
    expect(confirmSchedule({ ...old, date: '2020-06-09' }, before)).toContain('오늘 또는 이후');
    expect(confirmSchedule({ ...old, type: '포장이사' }, before)).toBe('');
  });
});

describe('같은 일정·서비스 답변의 고객·직원 정규화', () => {
  it('빈 일정 확정은 날짜 미정으로 남기되 희망 시기와 보관 종료일은 보존한다', () => {
    const data = { type: '보관이사', pickupDate: '2099-08-09', storagePeriod: '2주' };
    const before = captureScheduleDates(data);
    expect(confirmSchedule(data, before)).toBe('');
    expect(data).toMatchObject({
      date: '',
      dateDeferred: true,
      pickupDate: '2099-08-09',
      storagePeriod: '2주',
    });
    recordMoveDate(data, '', false, '  7월 말  ');
    expect(confirmSchedule(data)).toBe('');
    expect(data).toMatchObject({ period: '7월 말', dateDeferred: true });
  });
  it('잘못되거나 지난 날짜를 선택하면 기존 답을 보존하고 실패한 필드를 식별한다', () => {
    const data = { type: '보관이사', date: '2099-07-08', pickupDate: '2099-07-09', period: '' };
    const original = structuredClone(data);
    for (const invalid of ['2020-07-10', '2099-02-30', '다음주']) {
      expect(recordMoveDate(data, invalid)).not.toBe('');
      expect(recordPickupDate(data, invalid)).not.toBe('');
      expect(data).toEqual(original);
    }
    expect(scheduleIssue({ ...data, date: '2020-07-10' })?.field).toBe('date');
    expect(scheduleIssue({ ...data, pickupDate: '2099-07-07' })?.field).toBe('pickupDate');
    expect(confirmSchedule({ ...data, pickupDate: '2099-07-08' })).toBe('');
  });
  it('규모 변경 시 이전 평수 표시를 정리하고 저장된 미정은 같은 옵션 한 개로 선택한다', () => {
    const draft = { size: '용달(작은 짐)', previousSize: '이전 값', cargo: '건조기', type: '미정' };
    setScale(draft, '11~20평');
    expect(draft).not.toHaveProperty('previousSize');
    const result = editScopeChoices(draft);
    expect(result.value).toBe('상담 후 결정');
    expect([...result.cards, ...result.extra].filter(([value]) => value === result.value)).toHaveLength(1);
    expect(editScopeChoices({ ...draft, size: truck }).value).toBe('아직 모르겠어요');
    expect(
      kitchenPacking.read({ type: '보관이사', storagePacking: '포장이사', storageKitchen: '미정' }),
    ).toBe('상담 후 결정');
  });
});

it('다른 방식으로 바꿨다가 포장을 다시 비교하면 두 편집기에서 이전 주방 선택을 표시한다', () => {
  const estimate = { type: '일반이사', serviceDrafts: { staff: '필요 없어요' } };
  const packingCard = ([type]: readonly string[]) => type === '포장이사';
  expect(householdScope(estimate, true).cards.find(packingCard)?.[2]).toContain('직접 포장');
  expect(editScopeChoices(estimate).cards).toEqual(householdScope(estimate, true).cards);
  expect(householdScope(estimate, false).cards.find(packingCard)?.[2]).toContain('주방 짐과 옷도 포장');
});
