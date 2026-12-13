import { expect, it } from 'vitest';
import { transportQuestion } from '../src/features/address/services/transport-question';
import { prepareIntake } from '../src/features/consultation/adapter/intake';
import type { EstimateForm } from '../src/entities/estimate/model/form';
import { reviewThread, questionView } from '../src/features/conversation/adapter/question-view';
import { caseEstimateCard } from '../src/features/staff/adapter/active-record';
import { stopAnswers } from '../src/entities/address/services/answers';
import { reviewStops } from '../src/entities/estimate/adapter/stops';
import { preparationOverview } from '../src/features/consultation/preparation';
import { canCheckLift } from '../src/entities/address/model/lift-access';
import {
  dialConditions,
  prepareEstimate,
  replaceStreet,
} from '@move-estimate-lab/quote-domain/estimate-record';
import { itemCatalog, truck, helpAvailable } from '@move-estimate-lab/quote-domain';
import { followUpSummary } from '../src/features/consultation/services/customer-questions';
import { followUpChecklist } from '../src/features/staff/services/follow-up-checklist';
import { missingSpecification } from '../src/entities/inventory/model/missing-specification';

const trip = {
  size: truck,
  type: '일반이사',
  a0: '서울 마포구',
  a1: '서울 중구',
  way0: '계단',
  way1: '상담 후 결정',
  f0: '2',
  f1: '5',
  helpers0: helpAvailable,
  helpers1: '1명',
};

it('only suggests checking building access while the relevant stop is undecided', () => {
  expect(followUpSummary(trip).preparation).toContain('도착지 건물 운반 규정');
  expect(followUpSummary(trip).consultation).toContain('도착지 운반 방법');
  for (const change of [
    { way1: '엘리베이터' },
    { lift1: '없어요' },
    { use1: '불가능해요' },
    { pending: true },
    { f1: '1' },
    { type: '단순 운송' },
  ]) {
    expect(followUpSummary({ ...trip, ...change }).preparation).not.toContain('도착지 건물 운반 규정');
  }
});

it('keeps a building restriction separate from equipment choice, price assumptions and the other address', () => {
  const data: EstimateForm = { ...trip, way0: '상담 후 결정' };
  const hints = (form: EstimateForm) =>
    preparationOverview(form).tasks.filter(({ hint }) => hint.includes('관리사무소'));
  expect(hints(data).map((t) => t.target)).toEqual(['transport0']);
  expect(caseEstimateCard(data).document.route.stops[0].transport?.value).toBe('미정');
  expect(reviewStops(data).stops[0].transport?.value).toBe('상담 후 결정');
  expect(stopAnswers.transport(data, 0, { restriction: 'restricted' })).toBe(true);
  expect(data).toMatchObject({
    way0: '상담 후 결정',
    lift0: '있어요',
    use0: '불가능해요',
    a1: trip.a1,
    way1: trip.way1,
  });
  expect(hints(data).map((t) => t.target)).toEqual(['transport1']);
  expect(reviewStops(data).stops[0].facts).toContainEqual({ label: '엘리베이터', value: '이삿짐 운반 불가' });
  const { payload } = prepareIntake(data, {
    call: true,
    pictures: [],
    attach: false,
    time: '2030-01-01T12:00:00Z',
  });
  expect(dialConditions(data)).toMatchObject({ lift0: '있어요', use0: '불가능해요', way0: '상담 후 결정' });
  expect(followUpSummary(payload).preparation).not.toContain('출발지 건물 운반 규정');
  expect(followUpChecklist(payload, []).groups.flatMap((row) => row.items)).toContain('출발지 운반 방법');
  expect(prepareEstimate({ ...data, way0: '엘리베이터' }).way0).toBeUndefined();
  expect(transportQuestion(data, 0).cards.find(row => row.method === '엘리베이터')?.price).toBe('추가금 없음');
  expect(data.use0).toBe('불가능해요');
  const copy = { ...data };
  stopAnswers.transport(copy, 0, '엘리베이터');
  expect(copy.way0).toBe('엘리베이터');
  expect(copy.use0).toBeUndefined();
  expect(data.evidence0).toMatchObject({ lift: 'customer', use: 'customer' });
  stopAnswers.transport(data, 1, { restriction: 'absent' });
  expect(data.lift1).toBe('없어요');
  expect(canCheckLift(data, 1)).toBe(false);
  replaceStreet(data, 0, '서울 예시로 100');
  expect(data.use0).toBeUndefined();
  expect(data.lift0).toBeUndefined();
  expect(data.lift1).toBe('없어요');
  expect(data.way1).toBe('상담 후 결정');
});

it('shows the submitted memo next to an unresolved count without assuming a number or asking for the known count', () => {
  const memo = '출발과 도착 모두 제가 1명 돕습니다.';
  const item = '출발지 고객 측 운반 도움 인원';
  const data = { ...trip, requestNote: memo };
  const group = followUpChecklist(data, []).groups.find((row) => row.title.includes('메모와 대조'));
  expect(group?.items).toEqual([item]);
  expect(group?.notes).toEqual([['요청', memo]]);
  expect(followUpChecklist(data, [item]).groups.at(-1)).toMatchObject({
    checked: true,
    items: [item],
    notes: [['요청', memo]],
  });
  expect(followUpChecklist({ ...trip, requestNote: '오후 5시 이후 전화' }, []).otherNotes).toContainEqual([
    '요청',
    '오후 5시 이후 전화',
  ]);
  expect(data.helpers0).toBe(helpAvailable);
});

it('skips known and single-option inventory; only requests the missing part of partial answers', () => {
  const check = (name: string, detail = {}) => missingSpecification({ name, count: 1, ...detail });
  expect(check('강아지집')).toBeUndefined();
  expect(check('기타', { description: '분리한 책꽂이' })).toBeUndefined();
  expect(check('침대', { description: '일반침대(퀸)' })).toBeUndefined();
  expect(check('책상', { sizeOnly: '120cm' })).toBe('책상 종류 (120cm)');
  expect(check('침대', { description: '수납형침대', sizeUnspecified: true })).toBe('수납형침대 규격');
  const data = {
    ...trip,
    inventory: [{ name: '침대', count: 1, description: '수납형침대', sizeUnspecified: true }],
  };
  const old = '작성한 짐 목록과 메모에서 빠진 규격·작업';
  expect(followUpChecklist(data, [old]).groups.find((row) => row.checked)?.items).toContain(old);
  expect(followUpChecklist(data, [old]).groups.flatMap((row) => row.items)).not.toContain('수납형침대 규격');
});

it.each(['11~20평', truck])(
  'removes only the resolved kind from customer and staff checks for %s',
  (size) => {
    const partial = { name: '세탁기', count: 2, sizeOnly: '8kg' };
    const original = {
      ...trip,
      size,
      type: size === truck ? trip.type : '포장이사',
      inventory: [partial, { name: '책상', count: 1, sizeOnly: '120cm' }],
    };
    const handoff = { call: true, pictures: [], attach: false, time: '2030-01-01T12:00:00Z' };
    const snapshot = prepareIntake(original, handoff).payload;
    const pending = '세탁기 종류 (8kg)';
    const staffTasks = (draft) => followUpChecklist(draft, []).groups.flatMap((group) => group.items);
    expect(followUpSummary(original).targets.get(pending)).toBe('item0');
    expect(staffTasks(snapshot)).toContain(pending);
    const revised = structuredClone(original);
    itemCatalog.choose(revised.inventory[0], '드럼세탁기(8kg)');
    const { payload } = prepareIntake(revised, handoff);
    expect(snapshot.inventory[0]).toMatchObject(partial);
    expect(payload.inventory[0]).toMatchObject({ name: '세탁기', count: 2, description: '드럼세탁기(8kg)' });
    expect(dialConditions(revised).inventory).toEqual(payload.inventory);
    expect(payload.inventory[0]).not.toHaveProperty('sizeOnly');
    for (const checks of [followUpSummary(revised).preparation, staffTasks(payload)]) {
      expect(checks).toContain('책상 종류 (120cm)');
      expect(checks.join(' ')).not.toMatch(/세탁기 (종류|규격)/);
    }
  },
);

it.each(['11~20평', truck])('확인한 건물 규정은 %s 상담에서 운반 방법과 구분하고 다른 곳은 그대로 둔다', (size) => {
  const data = {
    ...trip, size, way0: '상담 후 결정',
    inventory: [{ name: '책상', description: '일반책상(120cm)', count: 2 }],
  };
  const before = preparationOverview(data);
  const initial = structuredClone(data);
  const next = questionView(data, { id: 'note0', van: size === truck });
  expect(next?.recent?.help?.title).toContain('엘리베이터');
  const hints = () => reviewThread(data).filter(t => t.id.startsWith('carry') && t.help).map(t => t.id);
  expect(hints()).toEqual(['carry0']);
  expect(before.next.target).toBe('transport0');
  expect(before.next.cue).toContain('관리실');
  expect(stopAnswers.transport(data, 0, { restriction: 'restricted' })).toBe(true);
  const revised = preparationOverview(data);
  expect(revised.count).toBe(before.count - 1);
  expect(revised.tasks.map(t => t.target)).toEqual(before.tasks.slice(1).map(t => t.target));
  expect(revised.next.target).toBe('transport1');
  expect(hints()).toEqual(['carry1']);
  expect(revised.decision).toContain('출발지');
  expect(revised.contact).toContain('출발지 운반 방법');
  for (const call of [false, true]) {
    const { payload } = prepareIntake(data, { call, pictures: [], attach: false, time: '2030-01-01T12:00:00Z' });
    expect(payload).toMatchObject({
      a1: initial.a1, f1: initial.f1, way1: initial.way1, inventory: initial.inventory,
      way0: '상담 후 결정', lift0: '있어요', use0: '불가능해요',
    });
    const questions = followUpChecklist(payload, []).groups.flatMap(g => g.items);
    expect(questions).toContain('출발지 운반 방법');
    expect(questions).not.toContain('출발지 건물 운반 규정');
    expect(preparationOverview(payload).tasks.map(t => t.target)).toEqual(revised.tasks.map(t => t.target));
  }
});

const confirmed: EstimateForm = {
  size: '11~20평', type: '포장이사', staff: '필요해요', date: '2099-04-22',
  a0: '예시 출발지', f0: '3', verified0: true, way0: '엘리베이터',
  a1: '예시 도착지', f1: '4', verified1: true, way1: '엘리베이터',
  distance: { source: 'manual', km: 15, from: '예시 출발지', to: '예시 도착지' },
  inventory: [{ name: '의자', description: '사무용의자', count: 3 }],
  largeItemStatus: '목록이 전부예요', looseItemStatus: '없어요',
};

it('연락처 안내에는 미정인 쪽만 남고 모두 확인하면 안내가 사라진다', () => {
  const missing = { ...confirmed, a1: '', pending: true, distance: undefined };
  expect(preparationOverview(missing).contact).toBe('도착지 주소는 상담 때 확인해요');
  expect(preparationOverview({ ...confirmed, date: '' }).contact).toBe('이사 날짜는 상담 때 확인해요');
  expect(preparationOverview(confirmed).contact).toBe('');
});

it('포장 범위와 짐을 보류하면 이미 입력한 평수는 확인 대상에 포함하지 않는다', () => {
  const data = { ...confirmed, type: '', inventory: [], inventoryDeferred: true, largeItemStatus: undefined, looseItemStatus: undefined };
  expect(preparationOverview(data).contact).toBe('이사 방식과 짐은 상담 때 확인해요');
  expect(preparationOverview({ ...data, size: '' }).contact).toBe('집 크기와 이사 방식은 상담 때 확인해요');
});

it('긴 상담 메모와 확인한 세탁기 용량을 연락처 요약에 다시 노출하지 않는다', () => {
  const check0 = '자세한 진입 방법과 관리실 연락에 필요한 긴 메모';
  const summary = preparationOverview({ ...confirmed, check0 });
  expect(summary.contact).toBe('건물 운반 조건은 상담 때 확인해요');
  expect(summary.consultation.join(' ')).toContain(check0);
  const washer = preparationOverview({
    ...confirmed, inventory: [{ name: '세탁기', count: 2, sizeOnly: '8kg' }],
  });
  expect(washer.contact).toBe('세탁기 종류는 상담 때 확인해요');
  expect(washer.next.label).toContain('8kg');
});
