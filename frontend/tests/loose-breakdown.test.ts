import { expect, test } from 'vitest';
import { truck, quoteConditions, loadInfo } from '@move-estimate-lab/quote-domain';
import {
  prepareEstimate,
  dialConditions,
  type EstimateConditions,
} from '@move-estimate-lab/quote-domain/estimate-record';
import { recordBreakdown, breakdownLabel } from '../src/entities/inventory/model/loose-items';
import { answerBoxCount, applyPackingAnswers } from '../src/entities/inventory/model/packing-check';
import { looseCounts } from '../src/features/inventory/model/loose-counts';
import { createPackingDraft } from '../src/features/inventory/model/packing-draft';
import { prepareIntake } from '../src/features/consultation/adapter/intake';
import { preparationOverview } from '../src/features/consultation/preparation';
import { followUpChecklist } from '../src/features/staff/services/follow-up-checklist';
import { savedPlanKey } from '../src/features/draft/services/saved-plan-key';
import { inventoryLines } from '../src/entities/inventory/model/summary';

const base = { size: '11~20평', type: '포장이사', largeItemStatus: '목록이 전부예요' };
const handoff = { call: true, pictures: [], attach: false, time: '2030-01-01T12:00:00Z' };
const customerChecks = (data: EstimateConditions) =>
  preparationOverview(data)
    .tasks.map((task) => task.label)
    .filter((label) => /잔짐|박스/.test(label));

test('already packed and pending boxes count exactly once and two explicit zeroes are not an unanswered quantity', () => {
  const draft: EstimateConditions = { ...base };
  recordBreakdown(draft, { packed: 0, toPack: 0 });
  expect(draft.looseItemStatus).toBe('없어요');
  expect(draft.looseBoxCount).toBeUndefined();
  expect(customerChecks(draft)).toEqual([]);
  expect(prepareIntake(draft, handoff).payload.looseBreakdown).toEqual({ packed: 0, toPack: 0 });
  recordBreakdown(draft, { packed: 0 });
  expect(draft.looseItemStatus).toBe('나중에 확인');
  expect(customerChecks(draft)).toEqual(['앞으로 포장할 잔짐']);
  recordBreakdown(draft, { toPack: 4 });
  expect(customerChecks(draft)).toEqual(['이미 포장한 박스 수']);
  recordBreakdown(draft, { packed: 2, toPack: 3 });
  expect(quoteConditions(draft).looseBoxCount).toBe(5);
  expect(customerChecks(draft)).toEqual([]);
  answerBoxCount(draft, 0);
  expect(prepareIntake(draft, handoff).payload).not.toHaveProperty('looseBreakdown');
  expect(customerChecks(draft)).toEqual([]);
  answerBoxCount(draft);
  expect(customerChecks(draft)).toEqual(['잔짐의 대략적인 양']);
});

test('customer-provided units survive handoff but are never priced as a made-up total', () => {
  const detail = { packed: 2, wardrobe: 3, shelves: 4, kitchen: 1, bedding: 2, drawers: 3 };
  const draft: EstimateConditions = { ...base, looseBoxCount: 999 };
  recordBreakdown(draft, detail);
  const { record, payload } = prepareIntake(draft, handoff);
  expect(payload.looseBreakdown).toEqual(detail);
  expect(dialConditions(draft).looseBreakdown).toEqual(detail);
  expect(payload).not.toHaveProperty('looseBoxCount');
  expect(quoteConditions(draft)).not.toHaveProperty('looseBreakdown');
  expect(loadInfo(quoteConditions(draft)).units).toBe(0);
  expect(inventoryLines(record).join(' ')).toContain(
    '이미 포장 2박스 · 옷장 3칸 · 책장 4단 · 주방 수납장 1칸 · 이불 2채 · 서랍 3칸',
  );
  expect(customerChecks(record)).toEqual([]);
  const staff = followUpChecklist(record, []).groups.flatMap((group) => group.items);
  expect(staff).toContain('수납공간 기준 잔짐의 포장량과 비용');
  expect(staff).not.toContain('잔짐의 대략적인 양');
  expect(prepareEstimate({ ...draft, size: truck, type: '단순 운송' })).not.toHaveProperty('looseBreakdown');
  expect(prepareEstimate({ ...draft, type: '일반이사' })).not.toHaveProperty('looseBreakdown');
  const original = savedPlanKey({ data: draft, price: {} });
  let packingDraft = createPackingDraft(draft, []);
  packingDraft.setBreakdown({ packed: 1, toPack: 8 });
  expect(savedPlanKey({ data: draft, price: {} })).toBe(original);
  const updated = { ...draft };
  applyPackingAnswers(updated, packingDraft.read());
  expect(savedPlanKey({ data: updated, price: {} })).not.toBe(original);
  expect(updated.looseBoxCount).toBe(9);
  expect(record.looseBreakdown).toEqual(detail);
  expect(prepareIntake(updated, handoff).payload.looseBreakdown).toEqual({ packed: 1, toPack: 8 });
  packingDraft = createPackingDraft(updated, []);
  packingDraft.setBoxCount(3);
  applyPackingAnswers(updated, packingDraft.read());
  expect(updated.looseBoxCount).toBe(3);
  expect(updated).not.toHaveProperty('looseBreakdown');
});

test('switching input units retains the other draft locally and emits only the active units', () => {
  let draft = looseCounts.begin({ packed: 0, wardrobe: 3 });
  draft = looseCounts.step(draft, 'bedding', 1);
  draft = looseCounts.write(draft, 'shelves', '4');
  draft = looseCounts.write(draft, 'toPack', '2');
  expect(looseCounts.measurements(draft)).toEqual({ packed: 0, wardrobe: 3, bedding: 1, shelves: 4 });
  expect(looseCounts.measurements({ ...draft, mode: 'boxes' })).toEqual({ packed: 0, toPack: 2 });
  const reduced = looseCounts.step(draft, 'bedding', -1);
  expect(breakdownLabel(looseCounts.measurements(reduced))).toBe('이미 포장 0박스 · 옷장 3칸 · 책장 4단');
  expect(looseCounts.write(reduced, 'wardrobe', '-1')).toBe(reduced);
});
