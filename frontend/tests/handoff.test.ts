import assert from 'node:assert/strict';
import { test } from 'vitest';
import { inventoryReplyText } from '../src/entities/inventory/model/summary';
import { deferInventory, answerBoxCount, offerCargoOnReview, writePackingAnswer } from '../src/entities/inventory/model/packing-check';
import { dialConditions } from '@move-estimate-lab/quote-domain/estimate-record';
import { estimateDocument, estimateText } from '../src/features/library/export/document';
import type { EstimateForm } from '../src/entities/estimate/model/form';
import { migrate } from '../src/features/draft/migrate.js';
import { setStorage } from '@move-estimate-lab/quote-domain/selection';
import { priceEstimate as estimate, band, truck, unknown } from '@move-estimate-lab/quote-domain';
import {
  answerCondition,
  buildingRecords,
  complexName,
  floorFromUnit,
  recordKey,
  setAddress,
  setBlock,
  suggestUnitFloor,
  toggleDestination,
  unitAddress,
} from '../src/entities/address/model/place.js';
import { followUpSummary } from '../src/features/consultation/services/customer-questions';
import { handoffNotes } from '../src/features/consultation/services/handoff-notes.js';
import { submission } from '../src/features/consultation/adapter/submission.js';
import { issues } from '../src/entities/estimate/services/follow-up';
import { recordMoveDate } from '../src/entities/schedule/services/update-move-date.js';
import { answerHelp, planReady } from '../src/entities/plan/model/conditions.js';
import { consultationBrief, consultationMemos, consultationPlace } from '../src/features/consultation/brief.js';

test('handoff', () => {
  const stored = { size: '11~20평', type: '포장이사', staff: '필요해요', storagePeriod: '10일' };
  setStorage(stored, true);
  stored.storagePeriod = '10일';
  assert.equal(estimate(stored).low, 186);
  assert.equal(estimate(stored).high, 240);
  assert.equal(estimate(submission(stored)).low, 186);
  assert.equal(estimate({ ...stored, storagePacking: '일반이사' }).low, 132);
  assert.equal(estimate({ ...stored, storagePacking: '반포장이사' }).low, 154);
  const trip = { size: truck, type: '단순 운송', a0: '출발', pending: true };
  assert(planReady(trip));
  assert.match(consultationBrief(trip).find((row) => row.label === '도착지').text, /주소 미정/);
  assert(issues(trip).미입력.includes('이사 날짜'));
  assert(issues(trip).미정.includes('도착지 주소와 차량 인계 위치'));
  assert(
    !Object.values(issues(trip))
      .flat()
      .some((line) => line.includes('건물 조건')),
  );
  assert(issues({ ...trip, pending: false }).미입력.includes('도착지 주소와 차량 인계 위치'));
  const typed = { ...trip, requestNote: '정문에서 만나요', handoff0: '정문' };
  assert(consultationBrief(typed).some((row) => row.text.includes('차량 인계 정문')));
  assert(consultationMemos(typed).some(([, text]) => text === typed.requestNote));
  assert(
    !Object.values(issues(typed, { requestsShown: true }))
      .flat()
      .includes('이사 전체 요청사항'),
  );
  assert(issues(typed)['확인 필요'].includes('이사 전체 요청사항'));
  assert(issues({ ...trip, later: true })['확인 필요'].includes('이사 날짜'));
  recordMoveDate(trip, '', true);
  assert(issues(submission(trip)).미정.includes('이사 날짜'));
  recordMoveDate(trip, '2035-04-18');
  assert(!Object.values(issues(trip)).flat().includes('이사 날짜'));
  recordMoveDate(trip, '');
  assert(issues(trip).미입력.includes('이사 날짜'));

  const delivery = { size: truck, type: '일반이사', a0: '출발', a1: '도착', f1: '3', way1: '계단' };
  const helped = { ...delivery, helpers0: '1명', helpers1: '없음' };
  assert.equal(estimate(helped).low, estimate(delivery).low + 8);
  assert.equal(estimate(helped).high, estimate(delivery).high);
  assert.match(consultationPlace(submission(helped), 0).join(), /도움 1명/);
  assert.match(consultationPlace(submission(helped), 1).join(), /도움 없음/);
  const both = estimate({ ...delivery, helpers0: '없음', helpers1: '없음' });
  const assisted = estimate({ ...delivery, helpers0: '1명', helpers1: '2명 이상' });
  assert.equal(both.low, assisted.low + 8);
  assert.equal(both.high, assisted.high + 12);
  assert.equal(both.low, estimate(helped).low);
  assert.equal(both.high, estimate(helped).high);
  assert.equal(estimate(delivery).low, assisted.low);
  assert.equal(estimate(delivery).high, both.high);
  assert(!estimate({ ...helped, type: '단순 운송' }).lines.some((l) => l.summary === '운반 인력'));
  assert.equal(submission(delivery).helpers1, undefined);
  assert(issues(delivery).미입력.includes('도착지 고객 측 운반 도움'));
  assert(issues({ ...delivery, helpers1: '미정' }).미정.includes('도착지 고객 측 운반 도움'));
  assert(
    !Object.values(issues({ ...helped, equipmentOnly1: true }))
      .flat()
      .includes('도착지 엘리베이터 유무'),
  );
  assert.equal(submission({ ...helped, type: '단순 운송' }).helpers0, undefined);
  assert.equal(submission({ ...helped, size: '10평 이하' }).helpers1, '없음');
  assert.equal(submission({ ...helped, type: '반포장이사' }).helpers0, '1명');
  assert.equal(submission({ ...helped, type: '포장이사' }).helpers0, undefined);
  toggleDestination(helped);
  assert.equal(submission(helped).helpers1, '없음');
  toggleDestination(helped);
  assert.equal(submission(helped).helpers1, '없음');
  setAddress(helped, 1, '새 주소', false);
  assert.equal(submission(helped).helpers1, '없음');
  const early = { size: truck, type: '일반이사', dateDeferred: true };
  assert(!planReady(early));
  answerHelp(early, '미정');
  assert(planReady(early));
  assert.equal(submission(early).helpers1, '미정');
  answerHelp(early, '있음');
  assert.equal(early.helpers0, '가능(인원 미정)');
  assert(issues(early).미정.includes('출발지 고객 측 운반 도움 인원'));
  early.helpers0 = '2명 이상';
  answerHelp(early, '있음');
  assert.equal(early.helpers0, '2명 이상');
  toggleDestination(early);
  assert(
    consultationBrief(submission(early)).some(
      (row) => row.label === '도착지' && row.text.includes('가능(인원 미정)'),
    ),
  );
  answerHelp(early, '없음');
  assert.equal(early.helpers0, '없음');
  assert.equal(early.helpers1, '없음');

  const edited = { f0: '12', way0: '계단', block0: '별관동', detail0: '401호' };
  assert.equal(unitAddress.text(edited, 0), '별관동 401호');
  for (const [input, block, detail] of [
    ['별관동 402호', '별관동', '402호'],
    ['101동 502호, 후문', '101동', '502호, 후문'],
    ['A동502호', 'A동', '502호'],
    ['502호', '', '502호'],
    ['역삼동 후문 경비실', '', '역삼동 후문 경비실'],
    ['', '', ''],
  ]) {
    unitAddress.update(edited, 0, input);
    assert.equal(edited.block0, block);
    assert.equal(edited.detail0, detail);
    assert.equal(edited.f0, '12');
    assert.equal(edited.way0, '계단');
  }

  for (const ambiguous of ['B102호', '502호, 601호', '502호, 지하에서 만나요', '1호', '후문']) {
    assert.equal(floorFromUnit(ambiguous), '');
  }
  for (const existing of [{ f0: '7' }, { skip0: true }, { floorSource0: 'manual' }]) {
    const data = { ...existing, detail0: '502호' };
    assert.equal(suggestUnitFloor(data, 0), false);
    assert.deepEqual(data, { ...existing, detail0: '502호' });
  }

  const inferred = { detail1: '502호', way1: '계단' };
  assert.equal(suggestUnitFloor(inferred, 1), true);
  assert.equal(inferred.f1, '5');
  inferred.detail1 = '';
  assert.equal(suggestUnitFloor(inferred, 1), true);
  assert.equal(inferred.f1, undefined);
  assert.equal(inferred.way1, '계단');

  const place = { type: '포장이사' };
  setAddress(place, 0, complexName, true, { id: 'demo', multi: true });
  setBlock(place, 0, '101');
  answerCondition(place, 0, 'use', unknown);
  const record = submission(place);
  const originalDate = buildingRecords.get(recordKey(place, 0)).asOf;
  buildingRecords.get(recordKey(place, 0)).asOf = '새 기록';
  const lines = consultationPlace(record, 0);
  assert.doesNotMatch(lines.join(' '), /고객 선택|엘리베이터 있어요|짐 운반 잘 모르겠어요/);
  const visible = consultationBrief({ ...record, detail0: '502호', f0: '5', way0: '계단' }).find(
    (row) => row.label === '출발지',
  );
  assert.match(visible.text, /502호 · 5층 · 계단/);
  assert.deepEqual(visible.conditions, []);
  assert(issues(record).미입력.includes('출발지 운반 방법'));
  assert(!Object.values(issues(record)).flat().some(item => item.includes('엘리베이터')));
  setBlock(place, 0, '102');
  assert(!consultationPlace(place, 0).join().includes(originalDate));
});

test('rescheduling keeps stop answers and clears obsolete date warnings in saved drafts', () => {
  const data = {
    date: '2031-03-10', way0: '계단', f0: '3', n0: '후문',
    helpers0: '1명', baseline0: {level:'3층', date:'2031-03-10'},
    check0: '날짜 변경', pending: true, savedDestination: {check1: '층수·날짜 변경'},
  };
  migrate(data);
  recordMoveDate(data, '2031-03-12');
  assert.equal(data.check0, undefined);
  assert.equal(data.savedDestination.check1, '층수 변경');
  assert.deepEqual([data.f0, data.way0, data.helpers0, data.n0], ['3', '계단', '1명', '후문']);
});

test('같은 건물 재선택은 운반 답변을 유지하고 다른 건물은 다시 입력한다', () => {
  const address = '서울 가상로 10';
  const stop = { a0: address, f0: '2', way0: '계단', helpers0: '1명', n0: '오전 가능' };
  setAddress(stop, 0, address, true, { id: 'building-a' });
  setAddress(stop, 0, '서울 가상동 20', true, { id: 'building-a' });
  setAddress(stop, 0, '서울 가상동 20', false);
  assert.equal(stop.f0, '2');
  assert.equal(stop.way0, '계단');
  assert.equal(stop.helpers0, '1명');
  assert.equal(stop.n0, '오전 가능');
  setAddress(stop, 0, '서울 가상동 20', true, { id: 'building-b' });
  assert.equal(stop.f0, undefined);
  assert.equal(stop.way0, undefined);
  assert.equal(stop.helpers0, undefined);
  assert.equal(stop.n0, undefined);
});

test('packing and van handoffs keep answered quantities and notes only once', () => {
  const packed = { size: '11~20평', type: '포장이사', staff: '필요해요', looseItemStatus: '있어요', looseBoxCount: 4 };
  const item = { name: '책상', count: 1 };
  const cases = [
    { ...packed, inventory: [item], largeItemStatus: '목록이 전부예요' },
    { size: truck, type: '단순 운송', inventory: [item], cargo: '모서리 보호' },
  ];
  for (const draft of cases) {
    const data = submission(draft);
    const { sections } = handoffNotes(data, estimate(data));
    const all = sections.flatMap(section => section.lines).join('\n');
    const contents = sections.find(section => section.title === '짐 목록').lines.join(' · ');
    const brief = consultationBrief(data).find(row => row.label === '등록한 짐');
    assert.equal(all.match(/책상 1개/g)?.length, 1);
    assert(brief && contents.includes(brief.text));
    if (draft.size === truck) assert.equal(all.match(/모서리 보호/g)?.length, 1);
    else assert.match(contents, /목록이 전부예요.*약 4박스/);
  }
  const boxes = submission(packed);
  assert(!Object.values(issues(boxes)).flat().includes('짐의 종류와 양'));
  assert(issues(boxes).미입력.includes('큰 짐 유무'));
  assert(issues({ ...boxes, looseBoxCount: undefined })['확인 필요'].includes('잔짐의 대략적인 양'));
  assert(!Object.values(issues({ ...boxes, looseItemStatus: '없어요' })).flat().includes('잔짐의 대략적인 양'));
  assert(issues({ size: truck, type: '단순 운송' }).미입력.includes('짐의 종류와 양'));
});

test('짐 미입력, 보류, 큰 짐 없음과 실제 품목은 상담·견적서에서 서로 구분된다', () => {
  const inventory = '짐의 종류와 양';
  const estimate: EstimateForm = { size: '11~20평', type: '포장이사' };
  const output = () => estimateText(estimateDocument({ data: submission(estimate) }));
  assert(issues(estimate).미입력.includes(inventory));
  assert.equal(inventoryReplyText(estimate), undefined);
  assert.match(output(), /짐 목록\n미입력/);
  deferInventory(estimate);
  assert.equal(inventoryReplyText(estimate), '나중에 정할게요');
  assert(issues(submission(estimate)).미정.includes(inventory));
  assert(dialConditions(estimate).inventoryDeferred);
  assert.match(output(), /짐 목록\n미정/);
  writePackingAnswer(estimate, 'largeItemStatus', '목록이 전부예요');
  answerBoxCount(estimate, 0);
  assert.equal(inventoryReplyText(estimate), '큰 짐은 없어요');
  assert(!Object.values(issues(estimate)).flat().includes(inventory));
  assert(!dialConditions(estimate).inventoryDeferred);
  assert.match(output(), /짐 목록\n큰 짐 · 없어요 · 잔짐 · 없어요/);
  assert.doesNotMatch(output(), /짐 목록\n미입력/);
  answerBoxCount(estimate, 4);
  deferInventory(estimate);
  assert.equal(estimate.looseBoxCount, 4);
  assert(issues(estimate).미정.includes('추가로 옮길 큰 짐'));
  const amended = { size: truck, inventoryDeferred: true, inventory: [{ name: '책상', count: 1 }] };
  assert(!submission(amended).inventoryDeferred);
  assert(!dialConditions(amended).inventoryDeferred);
  assert.match(inventoryReplyText(amended)!, /책상 1개/);
});

test('방식을 보류한 손님이 비교한 세 가지 금액과 해당 서비스 질문만 상담사에게 건넨다', () => {
  for (const size of [truck, unknown]) {
    const record = { size, type: '상담 후 결정' };
    const quote = estimate(record);
    const handoff = handoffNotes(record, quote);
    const alternatives = handoff.sections.find(section => section.title === '방식별 예상 비용');
    assert.equal(alternatives.lines.length, 3);
    assert.deepEqual(alternatives.lines, quote.options.map(option => option.label + ' ' + band(option)));
    assert(handoff.questions.미정.includes(size === truck ? '용달 운반 범위' : '이사 방식'));
    assert(!handoff.questions.미정.includes('포장 범위'));
    const untouched = handoffNotes({ size }, estimate({ size }));
    assert(!untouched.sections.some(section => section.title.includes('예상 비용')));
  }
});

test('용달 픽업 시간 보류는 이용자 답으로 전달되고 당일 배차일 때만 별도 확인한다', () => {
  const trip = { size: truck, type: '단순 운송', pickupTime: '', time: '2030-04-02T02:00:00Z' };
  const later = { ...trip, date: '2030-04-04' };
  const notes = handoffNotes(later, estimate(later));
  assert(notes.sections.flatMap(group => group.lines).includes('희망 픽업 시간 · 미정'));
  assert.deepEqual(issues(later), issues({ ...later, pickupTime: undefined }));
  const today = { ...trip, date: '2030-04-02' };
  const sameDay = handoffNotes(today, estimate(today));
  assert.equal(Object.values(sameDay.questions).flat().filter(item => item.includes('배차')).length, 1);
  assert(!sameDay.sections.flatMap(section => section.lines).includes('희망 픽업 시간 · 미정'));
});

test('용달 동승은 무응답과 따로 이동, 동승 희망, 미정을 구분하고 상담에도 한 번만 표시한다', () => {
  const van = { size: truck, type: '단순 운송' };
  for (const [choice, label] of [
    [{}, undefined],
    [{ rideRequested: false }, '따로 이동'],
    [{ rideRequested: true }, '희망'],
    [{ rideDeferred: true }, '미정'],
  ] as const) {
    const data = submission({ ...van, ...choice });
    const trip = estimateDocument({ data }).schedule.filter(row => row.label === '트럭 동승');
    assert.deepEqual(trip.map(row => row.value), label ? [label] : []);
    const notes = consultationBrief(data).find(row => row.label === '일정·방식')?.text || '';
    assert.equal(notes.match(/트럭 동승/g)?.length || 0, label ? 1 : 0);
    if (label) assert(notes.includes('트럭 동승 · ' + label));
    if (label === '따로 이동') {
      assert.equal(dialConditions(data).rideRequested, false);
      assert(!Object.values(issues(data)).flat().some(line => line.includes('동승')));
    }
  }
  const unknownTime = { ...van, pickupTime: '' };
  assert.deepEqual(estimateDocument({ data: unknownTime }).schedule.slice(1), [
    { label: '희망 픽업 시간', value: '미정' },
  ]);
  const notes = consultationBrief(unknownTime).find(row => row.label === '일정·방식')?.text || '';
  assert.equal(notes.match(/희망 픽업 시간 · 미정/g)?.length, 1);
  assert(!estimateDocument({ data: van }).schedule.some(row => row.label.includes('픽업')));
  const moved = submission({ size: '11~20평', type: '일반이사', rideRequested: false });
  assert(!estimateDocument({ data: moved }).schedule.some(row => row.label === '트럭 동승'));
});

test('출발지 도움 인원 미정과 도착지 도움 여부 미정이 다른 답으로 남는다', () => {
  const data = submission({
    size: '11~20평', type: '일반이사', a0: '출발지', a1: '도착지',
    way0: '계단', helpers0: '가능(인원 미정)', way1: '엘리베이터', helpers1: '미정',
  });
  const { stops, shared } = estimateDocument({ data }, { includePendingHelp: true }).route;
  assert.equal(shared, null);
  assert.deepEqual(stops[0].facts, [{ label: '함께 들 사람', value: '도움 가능 (인원 미정)' }]);
  assert.deepEqual(stops[1].facts, [{ label: '함께 들 사람', value: '미정' }]);
  assert.equal(stops[1].detailsLabel, '인원·메모 수정');
  assert(issues(data).미정.includes('출발지 고객 측 운반 도움 인원'));
  assert(issues(data).미정.includes('도착지 고객 측 운반 도움'));
  assert.deepEqual(estimateDocument({ data }).route.stops[1].facts, []);
  const untouched = { ...data, helpers1: undefined };
  assert.deepEqual(estimateDocument({ data: untouched }, { includePendingHelp: true }).route.stops[1].facts, []);
});

test('견적에서 포장으로 바꿨을 때만 미처 묻지 않은 잔짐을 상담에 남긴다', () => {
  const desk = { size: '11~20평', inventory: [{ name: '책상', count: 1 }] };
  const packing = { ...desk, type: '포장이사' };
  const customer = (data: EstimateForm) => followUpSummary(data).preparation.join(' ');
  assert(issues(submission(packing)).미입력.includes('잔짐 유무'));
  assert.match(customer(packing), /잔짐이 있는지/);
  assert.match(customer({ ...packing, looseItemStatus: '있어요' }), /잔짐의 대략적인 양/);
  for (const data of [
    { ...packing, looseItemStatus: '없어요' },
    { ...packing, looseItemStatus: '있어요', looseBoxCount: 2 },
    { ...desk, size: truck, type: '단순 운송' },
    { ...desk, type: '반포장이사' },
  ]) assert.doesNotMatch(customer(data), /잔짐/);
});

test('한 번도 짐을 묻지 않은 경로의 빈 견적에서만 짐을 제안한다', () => {
  const data = { size: '11~20평', type: '반포장이사' };
  assert(offerCargoOnReview(data));
  assert(offerCargoOnReview({ ...data, type: '일반이사' }));
  for (const changed of [
    { type: '포장이사' }, { size: truck }, { size: unknown }, { inventoryDeferred: true },
    { cargo: '옷장' }, { inventory: [{ name: '책상', count: 1 }] },
  ]) assert(!offerCargoOnReview({ ...data, ...changed }));
});
