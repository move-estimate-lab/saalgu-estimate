import assert from 'node:assert/strict';
import { test } from 'vitest';
import { groundCarry } from '@move-estimate-lab/quote-domain';
import { writeEstimateField } from '../src/app/forms/estimate-answer';
import { stopAnswers, confirmUnitFloor, editUnit } from '../src/entities/address/services/answers';
import { stopContinue, stopQuestion } from '../src/entities/address/services/stop-question';
import { refreshChanges } from '@move-estimate-lab/quote-domain/estimate-record';

test('editing a unit retains the ground-floor answer through intermediate keystrokes until a different floor is confirmed', () => {
  const estimate = {
    a0: '서울 가상로 1',
    detail0: '101호',
    f0: '1',
    floorSource0: 'unit',
    way0: groundCarry,
  };
  const edit = { detailOnly: true };
  const unit = { estimate, index: 0 as const, edit, visit: { placePhase: 'address' } };
  const floor = { ...unit, visit: { placePhase: 'floor' } };
  assert.equal(stopContinue(unit)?.action, 'enterFloor');
  editUnit(estimate, 0, '');
  assert.equal(stopContinue(floor)?.action, 'validateFloor');
  editUnit(estimate, 0, '102호');
  assert.equal(stopContinue(floor)?.action, 'save');
  assert.equal(estimate.way0, groundCarry);
  editUnit(estimate, 0, '202호');
  assert.equal(stopContinue(floor)?.action, 'enterCarry');
  refreshChanges(estimate, 0);
  assert.equal(estimate.way0, undefined);
});

test('restored van address questions remain separate from the later carrying questions', () => {
  const context = { estimate: { a1: '서울 가상로 3', f1: '3', way1: '계단' }, index: 1 as const };
  assert.equal(stopQuestion({ ...context, vanStep: 'destination' }), 'search');
  assert.equal(
    stopQuestion({ ...context, vanStep: 'destination', visit: { placePhase: 'address' } }),
    'vanUnit',
  );
  assert.equal(
    stopQuestion({ ...context, vanStep: 'unloading', visit: { placePhase: 'address' } }),
    'floor',
  );
  assert.equal(stopQuestion({ ...context, vanStep: 'unloading' }), 'carry');
  assert.equal(stopQuestion({ ...context, edit: { floorOnly: true } }), 'floor');
});

test('count and note edits preserve pending transport checks until a valid method is selected', () => {
  for (const index of [0, 1] as const) {
    const source = {
      type: '일반이사',
      [`a${index}`]: '테스트 주소',
      [`f${index}`]: '3',
      [`way${index}`]: '계단',
      [`check${index}`]: '층수 변경',
    };
    const page = { ...source },
      staff = { ...source };
    writeEstimateField(page, 'helpers' + index, ' 2명 이상 ');
    stopAnswers.choice(staff, { field: 'helpers', index }, ' 2명 이상 ');
    writeEstimateField(page, 'n' + index, ' 도착 전 연락 ');
    stopAnswers.note(staff, index, ' 도착 전 연락 ');
    assert.deepEqual(staff, page);
    assert.equal(staff[`check${index}`], '층수 변경');
    assert.equal(staff[`helpers${index}`], '2명 이상');
    assert.equal(staff[`n${index}`], '도착 전 연락');
    assert.equal(stopAnswers.transport(staff, index, groundCarry), false);
    assert.equal(staff[`way${index}`], '계단');
    assert.equal(stopAnswers.transport(staff, index, '상담 후 결정'), true);
    writeEstimateField(page, 'way' + index, '상담 후 결정');
    assert.deepEqual(staff, page);
    assert.equal(staff[`check${index}`], undefined);
    assert.equal(stopAnswers.choice(staff, { field: 'helpers', index }, '없음'), false);
    assert.equal(staff[`helpers${index}`], '2명 이상');
    // Comparing at confirmation keeps temporary unit edits from invalidating a first-floor answer.
    const unchanged = {
      [`f${index}`]: '1',
      [`way${index}`]: groundCarry,
      [`floorSource${index}`]: 'unit',
    };
    editUnit(unchanged, index, '202호');
    editUnit(unchanged, index, '101호');
    confirmUnitFloor(unchanged, index, '1');
    assert.equal(unchanged[`way${index}`], groundCarry);
    editUnit(unchanged, index, '202호');
    confirmUnitFloor(unchanged, index, '1');
    assert.equal(unchanged[`way${index}`], undefined);
  }
});
