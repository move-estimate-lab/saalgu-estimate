import { afterEach, expect, test, vi } from 'vitest';
import { priceEstimate, quoteConditions } from '@move-estimate-lab/quote-domain';
import { decodeQuote } from '../src/entities/quote/adapter/preview';
import { chargeFor, carryCostSummary, stopCharge } from '../src/entities/quote/model/charges';
import { previewKey, previewQuery } from '../src/entities/quote/query/preview';
import { savedPlanKey } from '../src/features/draft/services/saved-plan-key';
import { reviewCharges } from '../src/features/review/services/assumptions';

const route = {
  size: '11~20평',
  type: '포장이사',
  date: '2099-04-30',
  a0: '가상로 1',
  a1: '가상로 2',
  way0: '사다리차',
  way1: '상담 후 결정',
};

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('장비 기본료가 있어도 층수가 비어 있으면 두 장소 모두 운반비 미정이다', () => {
  const both = decodeQuote(priceEstimate(route));
  expect(both.pendingCarryStops).toEqual([0, 1]);
  expect(carryCostSummary(route, both)).toEqual({ exclusion: '운반비 일부 미정' });
  expect(reviewCharges(route, both).extra).toContain('출발·도착 운반 추가비');
  const one = decodeQuote(priceEstimate({ ...route, f0: '7층' }));
  expect(one.pendingCarryStops).toEqual([1]);
  expect(carryCostSummary(route, one)).toMatchObject({ exclusion: '도착 추가비 미정' });
});

test('견적서의 저장 금액과 장소는 문구 변경과 순서에 영향을 받지 않는다', () => {
  const quote = decodeQuote(priceEstimate({ ...route, f0: '7층' }));
  const original = stopCharge(quote, 0);
  const schedule = chargeFor(quote, 'schedule');
  original.label = '장비 운반';
  schedule.label = '저장 당시 일정';
  schedule.summary = '추가비';
  schedule.high += 4;
  quote.high += 4;
  quote.lines.reverse();
  const checked = decodeQuote(quote);
  expect(stopCharge(checked, 0)).toBe(original);
  expect(stopCharge(checked, 1)).toBeUndefined();
  expect(reviewCharges(route, checked).included).toContain('저장 당시 일정 5~9만 원');
});

test('새 메타데이터만 추가된 기존 저장본은 중복 생성하지 않고 실제 금액 차이는 보존한다', () => {
  const price = decodeQuote(priceEstimate(route));
  const { pendingCarryStops, ...older } = price;
  older.lines = price.lines.map(({ kind, stop, ...entry }) => entry);
  const old = decodeQuote(older);
  expect(stopCharge(old, 0).summary).toBe('사다리차');
  expect(chargeFor(old, 'schedule').low).toBe(5);
  const key = savedPlanKey({ data: route, price });
  expect(savedPlanKey({ data: route, price: old })).toBe(key);
  expect(savedPlanKey({ data: route, price: { ...old, high: old.high + 1 } })).not.toBe(key);
});

test('잘못된 합계, 운반 위치 또는 미확정액을 확정 견적으로 표시하지 않는다', () => {
  const q = decodeQuote(priceEstimate(route));
  for (const patch of [
    { low: -1 },
    { high: q.low - 1 },
    { low: q.low + 1 },
    { high: q.high + 1 },
    { pendingCarryStops: [0, 0] },
    { pendingCarryStops: [true] },
    { pendingCarryStops: [] },
    { lines: q.lines.map((line) => ({ ...line, stop: 2 })) },
    { fixedAmount: 1, low: 1, high: 1, lines: [] },
  ])
    expect(() => decodeQuote({ ...q, ...patch })).toThrow();
});

test('서울 자정 이후 같은 조건을 다시 계산하고 캐시 날짜와 원문 메모를 전송하지 않는다', async () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2099-04-30T14:59:59Z'));
  const estimate = { ...route, n0: '출입구 비공개 테스트' };
  const q = priceEstimate(estimate);
  const fetch = vi.fn().mockImplementation(async () => Response.json({ quote: q }));
  vi.stubGlobal('fetch', fetch);
  const key = previewKey(estimate);
  await previewQuery.fetch(key);
  vi.setSystemTime(new Date('2099-04-30T15:00:01Z'));
  const next = previewKey(estimate);
  expect(next).not.toBe(key);
  expect(previewQuery.read(next)).toBeUndefined();
  await previewQuery.fetch(next);
  expect(fetch).toHaveBeenCalledTimes(2);
  for (const [, request] of fetch.mock.calls) {
    expect(JSON.parse(request.body)).toEqual({ conditions: quoteConditions(estimate) });
    expect(request.body).not.toContain(estimate.n0);
  }
});

test('재조회 시작 후 늦게 도착한 기존 응답은 새 견적을 덮어쓰지 않는다', async () => {
  let finish!: (res: Response) => void;
  const waiting = new Promise<Response>((resolve) => {
    finish = resolve;
  });
  const key = previewKey({ ...route, a0: '다시 계산 1' });
  const old = priceEstimate(route);
  const fresh = priceEstimate({ ...route, f0: '12층' });
  const fetch = vi
    .fn()
    .mockReturnValueOnce(waiting)
    .mockResolvedValueOnce(Response.json({ quote: fresh }));
  vi.stubGlobal('fetch', fetch);
  const first = previewQuery.fetch(key);
  previewQuery.invalidate(key);
  await previewQuery.fetch(key);
  finish(Response.json({ quote: old }));
  await first;
  expect(previewQuery.read(key)).toEqual({ status: 'ready', quote: fresh });
});

test('비교 견적 범위와 저장한 비용 내역의 합계가 다르면 공유 화면에서 표시하지 않는다', () => {
  const comparison = priceEstimate({ size: '11~20평' });
  expect(decodeQuote(comparison)).toMatchObject({ rangeOnly: true });
  expect(() => decodeQuote({ ...comparison, high: comparison.high + 1 })).toThrow();
  const charge = priceEstimate(route);
  expect(() => decodeQuote({ ...comparison, lines: charge.lines })).toThrow();
  const { pendingCarryStops, ...legacy } = charge;
  legacy.lines = legacy.lines.map(({ kind, stop, ...line }) => line);
  expect(decodeQuote(legacy)).toEqual(legacy);
  expect(() => decodeQuote({ ...legacy, high: legacy.high - 1 })).toThrow();
});
