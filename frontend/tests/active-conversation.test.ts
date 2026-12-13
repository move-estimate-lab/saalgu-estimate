import { expect, it } from 'vitest';
import { truck } from '@move-estimate-lab/quote-domain';
import { setStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../src/entities/estimate/model/form';
import { tripText } from '../src/entities/schedule/model/requested-time';
import { scheduleTurns } from '../src/features/conversation/model/schedule-turns';
import { activeQuestion } from '../src/features/conversation/services/active-question';
import { stage } from '../src/features/navigation/model/stages';

it.each(['11~20평', truck])('%s 보관 미정과 미응답을 구분하고 날짜가 정해지면 기간 질문만 뺀다', (size) => {
  const van = size === truck;
  const form: EstimateForm = {
    size,
    type: '보관이사',
    storagePacking: van ? '단순 운송' : '포장이사',
    dateDeferred: true,
    pickupDeferred: true,
  };
  const turns = () => scheduleTurns(form, van);
  const visit = { stage: stage.plan, plan: 'schedule', ...(van ? { vanStep: 'schedule' as const } : {}) };
  expect(tripText.next(form)).toBe('storagePeriod');
  expect(turns().find((t) => t.id === 'storagePeriod')?.answer).toBeUndefined();
  tripText.write(form, 'storagePeriod', '');
  expect(tripText.next(form)).toBe('pickupTime');
  expect(turns().find((t) => t.id === 'storagePeriod')?.answer).toBe('아직 미정이에요');
  tripText.write(form, 'pickupTime', ' 오전 8시 ');
  expect(tripText.next(form)).toBe('deliveryTime');
  expect(activeQuestion(form, { ...visit, reply: 'deliveryTime' })).toMatchObject({
    turn: 'deliveryTime',
    progress: { title: '도착 희망 시간' },
  });
  tripText.write(form, 'deliveryTime', '');
  Object.assign(form, { date: '2099-04-22', pickupDate: '2099-04-25' });
  expect(tripText.next(form)).toBeUndefined();
  expect(turns().map((t) => t.id)).toEqual(['timing', 'storeDate', 'pickupDate', 'pickupTime', 'deliveryTime']);
  expect(turns().at(-2)?.answer).toBe('오전 8시');
  expect(turns().at(-1)?.answer).toBe('아직 미정이에요');
  setStorage(form, false);
  expect(activeQuestion(form, { ...visit, reply: 'deliveryTime' }).turn).toBe('schedule');
  expect(turns().map((t) => t.id)).toEqual(van ? ['schedule', 'pickupTime'] : ['schedule']);
  tripText.write(form, 'deliveryTime', '늦은 입력');
  expect(form.deliveryTime).toBeUndefined();
  setStorage(form, true);
  expect(form.deliveryTime).toBe('');
  expect(form.pickupTime).toBe('오전 8시');
});

it('인원 질문이 빠지면 저장된 진행 위치도 운반 메모로 표시하고 수정 중에는 답을 추가하지 않는다', () => {
  const data = { size: '11~20평', type: '포장이사', way1: '상담 후 결정' };
  const visit = { stage: stage.destination, phase: 'carryDetails' as const };
  const live = activeQuestion(data, visit);
  expect(live).toMatchObject({ turn: 'note1', progress: { title: '도착지 운반 메모' } });
  expect(activeQuestion(data, { ...visit, editing: true })).toEqual({ progress: live.progress });
});
