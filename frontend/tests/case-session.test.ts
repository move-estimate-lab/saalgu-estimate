import { expect, it, vi } from 'vitest';
import { caseHeader } from '../src/features/staff/adapter/active-record';
import { answerCommand } from '../src/features/staff/adapter/answer-command';
import { readStaffDetail } from '../src/features/staff/adapter/responses';
import { createCaseSession } from '../src/features/staff/model/case-edits';

function detail(id: string, revision = 0) {
  return readStaffDetail({
    name: id,
    phone: '',
    status: '대기',
    reviewed: ['도착지'],
    a0: id,
    a1: '도착지',
    inventory: [{ name: '책상', count: 1 }],
    consultation: {
      revision,
      changes: { a0: id + revision },
      removed: [],
      answers: { '통화 메모': { field: 'note', value: '최초 메모' } },
    },
  });
}

function openCase(id: string) {
  const record = detail(id, 1);
  const header = caseHeader({ owner: { key: '', id }, record, version: 'before' });
  return createCaseSession({ header, detail: record, initialize() {} });
}

it('다른 견적의 편집, 사진, 체크리스트와 변경 알림을 건드리지 않는다', () => {
  const a = openCase('가');
  const b = openCase('나');
  const onA = vi.fn();
  const onB = vi.fn();
  const unsubscribe = a.changes.subscribe(onA);
  b.changes.subscribe(onB);
  a.open({ kind: 'inventory' });
  b.open({ kind: 'inventory' });
  const draft = a.panel!;
  expect(draft.photoSession).toBeDefined();
  expect(draft.photoSession).not.toBe(b.panel!.photoSession);
  expect(a.estimate.a0).toBe('가');
  expect(draft.data.a0).toBe('가1');
  draft.data.inventory![0].count = 4;
  draft.notes['통화 메모'] = '임시';
  a.markReviewed(1, []);
  expect(onA).toHaveBeenCalledTimes(2);
  expect(onB).toHaveBeenCalledTimes(1);
  expect(b.current.review.checked).toEqual(['도착지']);
  expect(b.panel!.data.inventory![0].count).toBe(1);
  expect(b.panel!.notes['통화 메모']).toBe('최초 메모');
  unsubscribe();
  expect(a.close(draft)).toBe(true);
  expect(a.estimate.inventory![0].count).toBe(1);
  expect(a.current.estimate.notes['통화 메모']).toBe('최초 메모');
  expect(onA).toHaveBeenCalledTimes(2);
  expect(b.panel).toBeDefined();
});

it('같은 견적을 다시 연 뒤 이전 응답이 도착해도 현재 패널과 저장한 버전을 유지한다', () => {
  const session = openCase('가');
  const document = session.estimate;
  session.open({ kind: 'address', index: 0 });
  const stale = session.panel!;
  session.close(stale);
  session.open({ kind: 'floor', index: 1 });
  const current = session.panel!;
  current.data.f1 = '2.5층';
  expect(session.close(stale, detail('이전 요청', 2))).toBe(false);
  expect(session.panel).toBe(current);
  expect(answerCommand(session.header, current)).toMatchObject({
    id: '가',
    revision: 1,
    conditions: { a0: '가1', f1: '2.5층' },
    answers: [],
  });
  const saved = detail('가', 2);
  saved.estimate.current.f1 = current.data.f1;
  expect(session.close(current, saved)).toBe(true);
  session.markReviewed(1, []);
  expect(session.current.review.checked).toEqual(['도착지']);
  expect(session.header).toMatchObject({ revision: 2, viewVersion: 'after' });
  expect(session.estimate).toBe(document);
  expect(session.estimate).toMatchObject({ a0: '가2', f1: '2.5층' });
  expect(session.current.estimate.original.a0).toBe('가');
});
