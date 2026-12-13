import { describe, expect, it } from 'vitest';
import { groundCarry, quoteConditions, priceEstimate } from '@move-estimate-lab/quote-domain';
import type { EstimateForm } from '../src/entities/estimate/model/form';
import { editUnit } from '../src/entities/address/services/answers';
import { floorInput } from '../src/entities/address/model/floor';
import {
  confirmStopFloor,
  updateStopFloor,
  validateStopFloor,
} from '../src/entities/address/services/floor-editor';

describe.each([0, 1] as const)('공통 층수 편집, 경유지 %i', (index) => {
  it('상세주소의 추정값은 수동으로 편집할 때까지 따라가고 계단과 운반 메모를 보존한다', () => {
    const data: EstimateForm = { [`way${index}`]: '계단', [`n${index}`]: '오후 이사' };
    editUnit(data, index, '502호');
    expect(floorInput(data, index).value).toBe('5');
    updateStopFloor(data, index, { digits: '3' });
    editUnit(data, index, '601호');
    expect(floorInput(data, index).value).toBe('3');
    expect(confirmStopFloor(data, index)).toBe('');
    expect(data[`way${index}`]).toBe('계단');
    expect(data[`n${index}`]).toBe('오후 이사');
  });
  it('숫자와 지하 표기를 분리하고 반지하·미정·해제에도 같은 검증을 사용한다', () => {
    const data: EstimateForm = {};
    expect(updateStopFloor(data, index, { digits: 'B3' })).toBe(false);
    updateStopFloor(data, index, { digits: '2' });
    updateStopFloor(data, index, { mode: 'basement' });
    expect(data[`f${index}`]).toBe('지하 2');
    updateStopFloor(data, index, { mode: 'half' });
    expect(floorInput(data, index)).toMatchObject({ disabled: true, value: '반지하' });
    expect(updateStopFloor(data, index, { digits: '9' })).toBe(false);
    updateStopFloor(data, index, { mode: 'skip' });
    expect(data[`skip${index}`]).toBe(true);
    expect(confirmStopFloor(data, index)).toBe('');
    updateStopFloor(data, index, { mode: 'ground' });
    expect(floorInput(data, index)).toMatchObject({ disabled: false, value: '' });
    expect(validateStopFloor(data, index)).toMatch(/입력/);
    updateStopFloor(data, index, { digits: '1000' });
    expect(confirmStopFloor(data, index)).toMatch(/1~999층/);
  });
  it('지하 입력 중에는 미완성 층수만 제외하고 입력값과 반대편 조건을 유지한다', () => {
    const other = index === 0 ? 1 : 0;
    const key = 'f' + index;
    const data: EstimateForm = {
      size: '11~20평',
      type: '포장이사',
      [`way${index}`]: '계단',
      [`f${other}`]: '3',
    };
    const pending = priceEstimate(data);
    updateStopFloor(data, index, { mode: 'basement' });
    for (const digits of ['', '0', '1000']) {
      updateStopFloor(data, index, { digits });
      expect(confirmStopFloor(data, index)).not.toBe('');
      expect(quoteConditions(data)).not.toHaveProperty(key);
      expect(quoteConditions(data)).toHaveProperty('f' + other, '3');
      expect(priceEstimate(data)).toEqual(pending);
      expect(floorInput(data, index)).toMatchObject({ kind: 'basement', value: digits });
    }
    updateStopFloor(data, index, { digits: '2' });
    expect(confirmStopFloor(data, index)).toBe('');
    expect(quoteConditions(data)).toHaveProperty(key, '지하 2');
    expect(priceEstimate(data)).not.toEqual(pending);
    updateStopFloor(data, index, { mode: 'ground' });
    expect(quoteConditions(data)).toHaveProperty(key, '2');
    expect(confirmStopFloor(data, index)).toBe('');
  });
  it('호수로 추정한 층에 반 층을 표시하고 바뀐 주소의 다른 답은 유지한다', () => {
    const data: EstimateForm = { [`way${index}`]: groundCarry, [`n${index}`]: '오후' };
    editUnit(data, index, '101호');
    const step = floorInput(data, index).step;
    expect(step.value).toBe('1.5');
    updateStopFloor(data, index, { digits: step.value });
    expect(confirmStopFloor(data, index)).toBe('');
    expect(data[`way${index}`]).toBeUndefined();
    expect(floorInput(data, index).step.value).toBe('1');
    expect(data[`n${index}`]).toBe('오후');
    editUnit(data, index, '502호');
    expect(floorInput(data, index).value).toBe('1.5');
    expect(quoteConditions(data)[`f${index}`]).toBe('1.5');
    expect(updateStopFloor(data, index, { digits: '2.3' })).toBe(false);
  });
  it('숫자를 편집하는 중에는 이전 층 조건을 보존하고 제출 시에만 층 제한을 확인한다', () => {
    const data: EstimateForm = { [`f${index}`]: '1', [`way${index}`]: groundCarry };
    updateStopFloor(data, index, { digits: '' });
    updateStopFloor(data, index, { digits: '12' });
    expect(data[`way${index}`]).toBe(groundCarry);
    expect(confirmStopFloor(data, index)).toBe('');
    expect(data[`way${index}`]).toBeUndefined();
  });
});
