const min = 0;
const max = 3000;
const range = `${min}~${max.toLocaleString('ko-KR')}km`;

export const distanceInput = {
  min,
  max,
  step: 0.1,
  issue(validity: Pick<ValidityState, 'badInput' | 'stepMismatch' | 'rangeUnderflow' | 'rangeOverflow'>) {
    if (validity.badInput) return '거리를 숫자로 입력해 주세요.';
    if (validity.stepMismatch && !validity.rangeUnderflow && !validity.rangeOverflow)
      return '소수 첫째 자리까지만 입력해 주세요.';
    return range + ' 사이로 입력해 주세요.';
  },
};
