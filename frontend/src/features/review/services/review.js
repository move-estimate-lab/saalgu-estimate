import { stage, stageBefore, stopForStage } from '../../navigation/model/stages';
import { names } from '@move-estimate-lab/quote-domain';
import { complete, hasFloor } from '../../../entities/address/model/place';

export function missingAnswers(data, missing) {
  const steps = [];
  if (stageBefore(missing, stage.origin)) steps.push('이사 계획');
  names.forEach((name, i) => {
    if (complete(data, i)) return;
    const field = !data['a' + i]
      ? '주소'
      : !hasFloor(data, i)
        ? '층수'
        : '운반 방법';
    steps.push(name + ' ' + field);
  });
  const i = stopForStage(missing);
  return {
    steps,
    action:
      i === undefined
        ? '이사 계획 확인'
        : names[i] + (!data['a' + i] ? ' 주소 입력' : !hasFloor(data, i) ? ' 층수 입력' : ' 운반 확인'),
  };
}
