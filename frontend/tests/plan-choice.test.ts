import { expect, it } from 'vitest';
import { applyQuestionScope } from '@move-estimate-lab/quote-domain/selection';
import { applyComparedScope } from '../src/features/plan/services/service-choice';

it('adds storage to a previously selected packing scope and keeps an explicit kitchen preference', () => {
  const plan = { type: '포장이사', staff: '필요 없어요' };
  applyQuestionScope(plan, '포장이사', { serviceOnly: true });
  expect(plan.staff).toBe('필요 없어요');
  applyQuestionScope(plan, '보관이사', null);
  expect(plan).toMatchObject({
    type: '보관이사',
    storagePacking: '포장이사',
    storageKitchen: '필요 없어요',
  });
  applyComparedScope(plan, { type: '포장이사', staff: '필요해요', source: 'guide', help: '' });
  expect(plan).toMatchObject({ type: '보관이사', storageKitchen: '필요해요', serviceSource: 'guide' });
});

it('initializes a new packing selection without overwriting the original quote when comparing a copy', () => {
  const saved = { type: '일반이사', size: '11~20평' };
  const draft = structuredClone(saved);
  applyQuestionScope(draft, '포장이사', null);
  expect(draft).toMatchObject({ type: '포장이사', staff: '필요해요' });
  expect(saved).toEqual({ type: '일반이사', size: '11~20평' });
});

it('keeps both storage dates and the duration when the customer changes the packing scope', () => {
  const plan = { type: '보관이사', storagePacking: '일반이사', date: '2030-03-01', pickupDate: '2030-03-08', storagePeriod: '1주' };
  applyQuestionScope(plan, '반포장이사', { serviceOnly: true });
  expect(plan).toEqual({ type: '보관이사', storagePacking: '반포장이사', date: '2030-03-01', pickupDate: '2030-03-08', storagePeriod: '1주' });
});
