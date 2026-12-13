import { expect, it } from 'vitest';
import { comparedPlans } from '../src/features/library/adapter/comparison';
import { compareCargo } from '../src/features/library/services/compare-cargo';
import { estimateDocument, estimateText } from '../src/features/library/export/document';

const data = {
  size: '11~20평',
  type: '포장이사',
  a0: '같은 출발지',
  f0: '3',
  way0: '계단',
  largeItemStatus: '목록이 전부예요',
  looseItemStatus: '있어요',
  looseBoxCount: 3,
  inventory: [
    { name: '냉장고', description: '양문형냉장고(4도어)', count: 1, install: true, selfDisassembly: true },
    { name: '책상', count: 1 },
  ],
};
const price = { low: 70, high: 92, vehicle: '1톤', lines: [], missing: ['개별 작업비', '날짜 미정'] };

it('수량과 잔짐을 따로 비교하고, 운반만 바뀌면 주소는 한 번만 표시한다', () => {
  const saved = { data: structuredClone(data), price: structuredClone(price) };
  const result = comparedPlans(
    {
      data: {
        ...data,
        way0: '스카이차',
        looseBoxCount: 8,
        inventory: [
          { ...data.inventory[0], count: 2 },
          { name: '소파', count: 1 },
        ],
      },
      price: { ...price, low: 77, missing: ['개별 작업비'] },
    },
    saved,
  );
  expect(result.same).toBe(false);
  expect(result.amount.saved).toContain('70');
  expect(result.amount.current).toContain('77');
  expect(result.changes).toEqual(
    expect.arrayContaining([
      { label: '잔짐', current: '약 8박스', saved: '약 3박스' },
      { label: '출발지 운반', current: '스카이차', saved: '계단 이용' },
      { label: '미반영', current: '', saved: '날짜 미정' },
    ]),
  );
  expect(result.common.filter((r) => r.label === '출발지')).toHaveLength(1);
  expect(result.common.find((r) => r.label === '미반영')?.current).toBe('개별 작업비');
  expect(result.cargo.changes.map((row) => row.values)).toEqual([
    { current: '2개', saved: '1개' },
    { current: '1개', saved: '없음' },
    { current: '없음', saved: '1개' },
  ]);
  expect(saved).toEqual({ data, price });
});

it('등록 순서와 입력 경로에 상관없이 같은 규격과 작업만 합산한다', () => {
  const current = { ...data, inventory: [...data.inventory].reverse().concat({ name: '책상', count: 1 }) };
  const saved = { ...data, inventory: [data.inventory[0], { name: '책상', count: 2, source: '사진 제안' }] };
  const comparison = comparedPlans({ data: current, price }, { data: saved, price });
  expect(comparison.same).toBe(true);
  expect(comparison.cargo.changes).toHaveLength(0);
  expect(comparison.cargo.common.find((row) => row.name === '책상')?.count).toBe(2);
  const revised = {
    ...current,
    inventory: current.inventory.map((item) =>
      item.name === '냉장고' ? { ...item, selfDisassembly: false, disassemble: true } : item,
    ),
  };
  const change = comparedPlans({ data: revised, price }, { data: saved, price }).cargo.changes;
  expect(change).toHaveLength(1);
  expect(change[0].values.current).toContain('기사님 분해 요청');
  expect(change[0].values.saved).toContain('고객 직접 분해');
});

it('같은 이름의 규격이 여러 개 바뀌면 임의로 짝을 정하지 않는다', () => {
  const washer = (specification: string) => ({ name: '세탁기', specification, count: 1, notes: [] });
  const result = compareCargo(['7kg', '8kg', '9kg'].map(washer), ['9kg', '10kg', '11kg'].map(washer));
  expect(result.common).toEqual([washer('9kg')]);
  expect(result.changes).toHaveLength(4);
  expect(result.changes.every((change) => !change.saved || !change.current)).toBe(true);
});

it('저장된 방식별 금액이 없는 예전 기록을 지금 가격으로 채우지 않는다', () => {
  const result = comparedPlans({ data, price }, { data, price: { rangeOnly: true } });
  expect(result.amount.saved).toBe('방식별 기록 없음');
  expect(result.changes.find((row) => row.label === data.type)?.saved).toBe('');
});

it('품목이 없어도 박스만 있는 답과 짐 메모를 서로 다른 줄에 한 번씩 내보낸다', () => {
  const document = estimateDocument({ data: { ...data, cargo: '오전 상차', inventory: [] } });
  const text = estimateText(document);
  expect(text.match(/3박스/g)).toHaveLength(1);
  expect(text).toContain('큰 짐 · 없어요');
  expect(text).toContain('잔짐 · 약 3박스\n짐 메모  오전 상차');
  expect(text).not.toContain('짐 메모  큰 짐');
});
