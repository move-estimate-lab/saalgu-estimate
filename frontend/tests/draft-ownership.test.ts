import { afterEach, expect, it, vi } from 'vitest';
import { createRecentStorage } from '../src/features/draft/recent-storage';
import { deviceDraft } from '../src/features/draft/adapter/device-draft';
import { replyPosition } from '../src/features/draft/adapter/conversation-position';
import {
  findSavedPlan,
  savedPlanKey,
  savedVersions,
  uniqueSavedPlans,
} from '../src/features/draft/services/saved-plan-key';
import { savedCard } from '../src/features/library/adapter/saved-card';
import { priceEstimate } from '@move-estimate-lab/quote-domain';
import { stage } from '../src/features/navigation/model/stages';

afterEach(() => vi.unstubAllGlobals());

function separateTabs() {
  const documents = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => documents.get(key) ?? null,
    setItem: (key: string, value: string) => documents.set(key, value),
    removeItem: (key: string) => documents.delete(key),
  });
  return { older: createRecentStorage('demo'), newer: createRecentStorage('demo') };
}

it('같은 세션에서 복제된 탭도 나중에 쓴 입력을 덮거나 지우지 않는다', () => {
  const { older, newer } = separateTabs();
  const first = { run: 'same', data: { size: '11~20평' }, chatTurn: 'pickupTime', chatText: '' };
  older.write(first);
  const seen = older.read();
  const typed = { ...first, chatText: '오후 1시' };
  newer.write(typed);
  older.write(first);
  older.savePendingItems('same', { turn: 'cargo' });
  expect(older.owned('same')).toBeNull();
  older.clear(seen);
  expect(newer.read()).toMatchObject(typed);
  expect(newer.read()).not.toHaveProperty('pendingItems');
  newer.clear(newer.owned('same'));
  expect(older.read()).toBeNull();
});

it('탭 복원은 기기 기록을 바꾸지 않고 실제 입력을 바꿨을 때만 이어 쓰기를 갱신한다', () => {
  const { older, newer } = separateTabs();
  const first = { run: 'a', data: { size: '21~45평' }, chatTurn: 'note', chatNote: '전화' };
  const second = { ...first, run: 'b', chatNote: '문자' };
  newer.write(second);
  older.restoreSession(first);
  older.write(first);
  expect(older.read()).toMatchObject(second);
  expect(older.owned(first.run)).toBeNull();
  older.write({ ...first, chatNote: '먼저 전화' });
  expect(older.read().chatNote).toBe('먼저 전화');
  expect(newer.owned(second.run)).toBeNull();
});

it('기기용 이어 쓰기에는 답 위치만 남기고 다른 화면의 연락처와 편집본은 빼 둔다', () => {
  const reply = { chatTurn: 'unit', chatStreet: '보내기 전', manualFloor: false, placePhase: 'unit' };
  const position = { ...reply, step: stage.destination, edit: { name: '연락처' }, contacting: true, scroll: 70 };
  const saved = deviceDraft.archived({ source: { size: '11~20평' }, price: {}, position });
  expect(replyPosition(saved.resume)).toEqual(reply);
  expect(saved.resume).toEqual({ ...reply, step: position.step });
});

it('현재 견적이 같아도 포장으로 되돌릴 때 쓸 잔짐 답이 다르면 원본은 보존한다', () => {
  const keep = (looseBoxCount: number) =>
    deviceDraft.archived({
      source: { size: '11~20평', type: '반포장이사', looseItemStatus: '있어요', looseBoxCount },
      price: {},
      position: undefined,
    });
  const first = keep(4);
  const other = keep(9);
  expect(first.data).toEqual(other.data);
  expect(deviceDraft.answers(first)).toMatchObject({ looseBoxCount: 4 });
  expect(deviceDraft.answers(other)).toMatchObject({ looseBoxCount: 9 });
  expect(savedPlanKey(first)).not.toBe(savedPlanKey(other));
  expect(findSavedPlan([first], other)).toBeUndefined();
  expect(findSavedPlan([first], keep(4))).toBe(first);
});

it('빈 목록의 생성 여부만 달라도 동일한 답은 한 번만 노출하고, 다른 응답과는 구분한다', () => {
  const data = { size: '11~20평', type: '반포장이사' };
  const price = priceEstimate(data);
  const original = { id: 'a', at: 1, data, price };
  const opened = { ...original, id: 'b', data: { ...data, inventory: [] } };
  const deferred = { ...original, id: 'c', data: { ...data, inventoryDeferred: true } };
  const none = { ...original, id: 'd', data: { ...data, largeItemStatus: '목록이 전부예요' } };
  expect(uniqueSavedPlans([opened, original, none, deferred])).toEqual([opened, none, deferred]);
  const box = (looseBoxCount: number) => ({ looseItemStatus: '있어요', looseBoxCount });
  const plans = [
    { ...opened, inactive: box(9) },
    { ...original, inactive: box(4) },
  ];
  const cards = savedVersions(plans).map(savedCard);
  expect(cards.map((card) => card.heading.retained)).toEqual([
    '포장으로 바꾸면 잔짐 약 9박스',
    '포장으로 바꾸면 잔짐 약 4박스',
  ]);
  expect(cards[0].summary).toEqual(cards[1].summary);
  expect(savedVersions(plans.slice(0, 1)).map(savedCard)[0].heading.retained).toBe('');
});
