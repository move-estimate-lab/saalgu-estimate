import { afterEach, expect, it } from 'vitest';
import {
  fallbackDestination,
  editReturnDistance,
  toolDestination,
} from '../src/features/navigation/services/back-route';
import { returnContext, returnFocus } from '../src/features/navigation/services/restore-target';
import { readingOffset } from '../src/features/navigation/services/reading-offset';
import {
  beginPhoto,
  finishPhoto,
  cancelPhotoAnalysis,
  createPhotoSession,
} from '../src/features/inventory/photo-session';
import { suggestedItems, mergePhotoSuggestions } from '../src/features/inventory/services/photo-items';
import { calendarMonth } from '../src/features/calendar/services/month';
import { transportQuestion } from '../src/features/address/services/transport-question';
import { vanRateSelection } from '../src/features/plan/services/van-comparison';

const photos = createPhotoSession();
afterEach(() => cancelPhotoAnalysis(photos));
it('뒤로 가면 도착지 운반에서 상세 주소로, 상세 주소에서 검색으로 돌아간다', () => {
  const base = { estimate: { a1: '건물' }, step: 3, trip: false, vanStep: '', carryVisible: false };
  expect(fallbackDestination({ ...base, visit: { placePhase: 'carry' } })).toEqual({
    kind: 'place',
    phase: 'address',
  });
  expect(fallbackDestination({ ...base, visit: { placePhase: 'address' } })).toEqual({
    kind: 'place',
    phase: 'search',
  });
  expect(editReturnDistance({ a: { parent: 'b' }, b: { parent: 'a' } }, 'a', 'missing')).toBe(0);
  expect(editReturnDistance({ a: { parent: 'b' }, b: {} }, 'a', 'b')).toBe(1);
});
it('같은 패널에서도 조건과 비교 경로가 같은 방문으로만 복귀한다', () => {
  const chain = [
    { page: 'quote', value: 'origin' },
    { page: 'compare', comparison: 'van' },
    { page: 'inventory' },
  ];
  expect(toolDestination(chain, chain[0])).toEqual({ kind: 'back', distance: -2 });
  expect(toolDestination(chain, { page: 'compare', comparison: 'packing' })).toEqual({ kind: 'push' });
  expect(toolDestination(chain, chain[2])).toEqual({ kind: 'current' });
});
it('복귀할 화면이 패널이면 패널, 주소 검색에서 돌아오면 주소 트리거가 포커스를 받는다', () => {
  const ctx = returnContext(
    'place',
    { s: 2 },
    { parentPageId: 'place', lookup: 0, sheet: 'search', step: 2 },
  );
  const base = { ...ctx, lookup: undefined, hasAddressTrigger: true, sheet: '' };
  expect(returnFocus(base)).toBe('address-trigger');
  expect(returnFocus({ ...base, sheet: 'call' })).toBe('sheet');
  expect(returnFocus({ ...base, lookup: 0 })).toBe('lookup');
  expect(readingOffset({ top: 540, height: 60 }, 700, { top: 50, bottom: 600 })).toBe(0);
});
it('취소된 사진 분석이 뒤늦게 끝나도 다음 분석과 재시도 파일을 덮어쓰지 않는다', () => {
  const file = new File(['image'], 'a.jpg');
  const first = beginPhoto(photos, file)!;
  expect(beginPhoto(photos, file)).toBeNull();
  cancelPhotoAnalysis(photos);
  const second = beginPhoto(photos, file)!;
  expect(first.signal.aborted).toBe(true);
  expect(finishPhoto(photos, first, file)).toBe(false);
  expect(photos.retryFile).toBeNull();
  expect(finishPhoto(photos, second, file)).toBe(true);
  expect(photos.retryFile).toBe(file);
  expect(suggestedItems([{ class: 'sofa' }, { class: 'couch' }, { class: 'unknown' }])).toEqual([
    { name: '소파', count: 2, source: '사진 제안' },
  ]);
  expect(mergePhotoSuggestions(['a', 'b', 'c'], 'a')).toBe('duplicate');
  expect(mergePhotoSuggestions(['a', 'b', 'c'], 'd')).toBe('full');
});
it('윤달의 마지막 날짜와 지나간 날을 구분한다', () => {
  const { cells } = calendarMonth({}, '2028-02', '', '2028-02-28', () => ({ low: 0 }));
  expect(cells.at(-1)).toMatchObject({ day: '2028-02-29', past: false });
  expect(cells[26].past).toBe(true);
  expect(cells[27].current).toBe(true);
});
it('용달 조건 비교는 기존 견적을 보존하고 층수에 맞는 질문을 만든다', () => {
  const saved = { type: '단순 운송', f0: '1', way0: '계단' };
  const candidate = vanRateSelection(saved, 'crew').candidate;
  expect(candidate.type).toBe('일반이사');
  expect(saved.type).toBe('단순 운송');
  const question = transportQuestion(saved, 0);
  expect(question.ground).toBe(true);
  expect(question.cards.some((choice) => choice.title === '계단을 지나야 해요')).toBe(true);
});

it('뒤로 돌아올 때 이미 보이던 금액과 선택한 행을 함께 보여 주되 화면보다 큰 행은 시작점을 지킨다', () => {
  const bounds = { top: 70, bottom: 530 };
  const row = { top: 320, height: 136 };
  expect(readingOffset(row, 280, bounds, 259)).toBe(-9);
  expect(readingOffset(row, 280, bounds)).toBe(40);
  expect(readingOffset({ top: 320, height: 520 }, 280, bounds, 259)).toBe(250);
});
