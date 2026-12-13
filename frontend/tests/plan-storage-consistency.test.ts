import { selectStorageScope } from '../src/entities/plan/model/conditions';
import { packingQuoteCandidate } from '../src/entities/plan/services/packing-price';
import { afterEach, expect, test, vi } from 'vitest';
import { calendarPanelMonth, approximateMonthChoices } from '../src/features/calendar/services/month';
import { openCalendarSelection, panelControllerState } from '../src/features/calendar/model/selection';
import { resumeConsultation } from '../src/features/consultation/consultation-draft';
import { readSession } from '../src/features/draft/session-storage';
import { samePlanConditions } from '../src/features/draft/services/saved-plan-key';
import { kitchenPacking } from '../src/entities/plan/model/kitchen-packing';
import { truck } from '@move-estimate-lab/quote-domain';
import { availablePackingChoices } from '../src/entities/plan/model/storage-packing';

const originalSelection = { ...panelControllerState };
afterEach(() => {
  Object.assign(panelControllerState, originalSelection);
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('보관 포장 선택과 일반 포장 선택은 각각의 주방 답변을 수정하고 상담 재개 시 복원한다', () => {
  const base = { type: '보관이사', storagePacking: '포장이사', storageKitchen: '필요해요' };
  expect(packingQuoteCandidate({...base, storagePeriod: '2주'}, '필요 없어요')).toMatchObject({
    type: '보관이사', storagePacking: '포장이사', storageKitchen: '필요 없어요', storagePeriod: '2주',
  });
  const edited = { ...base };
  kitchenPacking.write(edited, '필요 없어요');
  selectStorageScope(edited, '포장이사');
  const restored = resumeConsultation(base, { base, data: edited });
  expect(kitchenPacking.read(restored.data)).toBe('필요 없어요');
  expect(base.storageKitchen).toBe('필요해요');
  expect(restored.data).not.toHaveProperty('staff');
  expect(kitchenPacking.field({ type: '포장이사' })).toBe('staff');
  const choices = availablePackingChoices({ size: truck }).map(option => option.value);
  expect(choices).toContain('단순 운송');
  expect(new Set(choices).size).toBe(choices.length);
});

test('보관을 해제하면 남은 찾는 날은 일반 상담의 달력을 제한하지 않는다', () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2035-01-01T00:00:00Z'));
  const date = '2035-02-20';
  const plain = { type: '일반이사', date, pickupDate: '2035-02-01' };
  for (const [data, allowed] of [[plain, true], [{ ...plain, type: '보관이사' }, false]] as const) {
    openCalendarSelection(data, 'callDate');
    expect(panelControllerState.calendarChoice).toBe(allowed ? date : '');
    const grid = calendarPanelMonth(data, { ...panelControllerState, monthKey: '2035-02' }, '', '2035-01-01', vi.fn());
    expect(grid?.cells.find(day => day.day === date)?.past).toBe(!allowed);
  }
  expect(approximateMonthChoices('2035-12-15')[1].value).toBe('2036년 1월 중');
});

test('이전 초안의 키 순서와 손상된 탭 저장 데이터에 견적 복원이 중단되지 않는다', () => {
  expect(samePlanConditions({ site0: { id: '1', source: 'a' }, a0: '서울' }, { a0: '서울', site0: { source: 'a', id: '1' } })).toBe(true);
  for (const raw of ['null', '{', '{"d":[]}']) {
    vi.stubGlobal('sessionStorage', { getItem: () => raw });
    expect(readSession()).toEqual({});
  }
});

test('저장한 견적을 비교할 때 달력의 비활성 입력 기록은 제외한다', () => {
  const saved = {date: '2030-02-04', period: '2월 초'};
  expect(samePlanConditions(saved, {date: saved.date, calendarPeriodDraft:'2월 초'})).toBe(true);
  expect(samePlanConditions({period:'2월 초'}, {period:'2월 말'})).toBe(false);
});
