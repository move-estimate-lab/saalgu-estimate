import { inventoryQuantity } from '../src/entities/inventory/model/quantity';
import { afterEach, expect, test, vi } from 'vitest';
import { priceEstimate } from '@move-estimate-lab/quote-domain';
import { previewKey, previewQuery } from '../src/entities/quote/query/preview';
import { readSubmissionReceipt } from '../src/features/consultation/adapter/receipt';
import { answerCommand } from '../src/features/staff/adapter/answer-command';
import { estimateConditions } from '@move-estimate-lab/quote-domain/estimate-record';
import { prepareIntake } from '../src/features/consultation/adapter/intake';

afterEach(() => vi.unstubAllGlobals());

test('the preview query shares in-flight requests and can retry a failed key', async () => {
  const estimate = { type: '포장이사', size: '11~20평' };
  const key = previewKey(estimate);
  const quote = priceEstimate(estimate);
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response('{}', { status: 503 }))
    .mockResolvedValueOnce(Response.json({ quote }));
  vi.stubGlobal('fetch', fetch);
  const first = previewQuery.fetch(key);
  expect(previewQuery.fetch(key)).toBe(first);
  await expect(first).rejects.toThrow();
  expect(previewQuery.read(key)?.status).toBe('error');
  expect(await previewQuery.fetch(key)).toEqual(quote);
  expect(await previewQuery.fetch(key)).toEqual(quote);
  expect(fetch).toHaveBeenCalledTimes(2);
});

test('intake projects consented attachments and requires the server quote for the receipt', () => {
  const draft = {
    name: '고객',
    phone: '01000000000',
    quote: 'old',
    photos: ['older attachment'],
    consents: { contact: true, partner: true },
  };
  const input = { call: false, pictures: ['photo'], attach: false, time: '2026-12-11' };
  const { record, payload } = prepareIntake(draft, input);
  expect(record).not.toHaveProperty('photos');
  expect(payload.photos).toEqual([]);
  expect(payload).not.toHaveProperty('quote');
  expect(payload).not.toHaveProperty('categories');
  expect(payload).not.toHaveProperty('questions');
  expect(draft.quote).toBe('old');
  expect(prepareIntake(draft, { ...input, attach: true }).payload.photos).toEqual(['photo']);
  expect(() => readSubmissionReceipt({ receipt: '1234567890', quote: { low: 1 } })).toThrow();
});

test('total item quantity adds counts from restored and newly edited rows numerically', () => {
  expect(inventoryQuantity([{ count: '2' }, { count: 3 }])).toBe(5);
  expect(inventoryQuantity([])).toBe(0);
});

test('receipts and consultation edits share persisted conditions and keep call notes outside them', () => {
  const draft = {
    type: '일반이사', size: '11~20평', date: '2030-02-03', period: '2월 초',
    pickupDate: '2030-02-10', staff: '직접 포장', cargo: '용달용 메모',
    a0: '역삼동', f0: '3', way0: '계단', n0: '정문으로 와 주세요', requestNote: '오전 희망',
  };
  const intact = structuredClone(draft);
  const { payload } = prepareIntake(draft, {
    call: false, pictures: [], attach: false, time: '2026-12-11',
  });
  const command = answerCommand({
    owner: { key: 'fixture', id: 'fixture' }, name: '', phone: '', status: '상담 중',
    revision: 2, viewVersion: 'after', photos: [],
  }, { section: 'notes', data: draft, previousNotes: {}, notes: { '통화 메모': '회신 예정' } });
  expect(command.conditions).toEqual(estimateConditions(payload));
  expect(command.conditions).toMatchObject({ f0: '3', way0: '계단', n0: draft.n0, requestNote: draft.requestNote });
  for (const stale of ['period', 'pickupDate', 'staff', 'cargo']) expect(command.conditions).not.toHaveProperty(stale);
  expect(command.answers).toEqual([{ field: 'note', item: '통화 메모', value: '회신 예정' }]);
  expect(draft).toEqual(intact);
});

test('an optional van pickup time survives both advance and same-day intake', () => {
  const draft = {
    size: '용달(작은 짐)', type: '일반이사', date: '2030-01-02', pickupTime: '오전 8시',
    time: '2029-12-30T00:00:00Z',
  };
  const input = { call: true, pictures: [], attach: false, time: '2030-01-01T15:01:00Z' };
  expect(prepareIntake(draft, input).payload.pickupTime).toBe('오전 8시');
  expect(prepareIntake(draft, { ...input, time: '2030-01-01T14:59:00Z' }).payload)
    .toHaveProperty('pickupTime', '오전 8시');
});

test('handoff retains relevant optional answers when switching between household and van moves', () => {
  const input = { call: true, pictures: [], attach: false, time: '2030-01-01T12:00:00Z' };
  const draft = {
    type: '포장이사', size: '11~20평', largeItemStatus: '목록이 전부예요', looseItemStatus: '있어요',
    pickupTime: '오후 6시', rideRequested: true,
  };
  const packed = prepareIntake(draft, input).payload;
  expect(packed).toMatchObject({ largeItemStatus: '목록이 전부예요', looseItemStatus: '있어요' });
  expect(packed).not.toHaveProperty('rideRequested');
  expect(packed).not.toHaveProperty('pickupTime');
  const van = prepareIntake({ ...draft, size: '용달(작은 짐)', type: '단순 운송' }, input).payload;
  expect(van).toMatchObject({ pickupTime: '오후 6시', rideRequested: true });
  expect(van).not.toHaveProperty('largeItemStatus');
  expect(van).not.toHaveProperty('looseItemStatus');
});
