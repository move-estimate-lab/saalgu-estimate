import { carryMethods, groundCarry, unknown } from '@move-estimate-lab/quote-domain';
import { buildingAccess, hasCarryAnswer } from '@move-estimate-lab/quote-domain/estimate-record';

const needsWay = (data, index) => Boolean(buildingAccess.restriction(data, index));
const answerCondition = buildingAccess.record;

function hasTransportMethod(data, index) {
  const method = data['way' + index];
  return carryMethods.decided(method);
}

// A requested elevator ride implies working defaults for the editor, not
// independent confirmation by the customer or building management.
function liftDefaults(data, index) {
  const elevator = data['way' + index] === '엘리베이터';
  const lift = data['lift' + index] || (elevator ? '있어요' : '');
  const use = lift === '있어요' ? data['use' + index] || (elevator ? '가능해요' : '') : '';
  return {
    lift,
    use,
  };
}

function canFinishFloorEdit(data, index, edit) {
  if (!edit) return false;
  const confirmed = Boolean(data['baseline' + index]);
  if (edit.detailOnly && !confirmed && !data['way' + index]) return true;
  return hasCarryAnswer(data, index) &&
    (edit.floorOnly || edit.detailOnly || confirmed || Boolean(data['way' + index]));
}

function liftText(d, i) {
  let l = d['lift' + i],
    u = d['use' + i];
  return !l
    ? ''
    : l === unknown
      ? '엘리베이터 유무 미확인'
      : l === '없어요'
        ? '엘리베이터 없음'
        : '엘리베이터 있음' +
          (u
            ? ' · ' +
              (u === unknown ? '짐 운반 미확인' : '짐 운반 ' + (u === '가능해요' ? '가능' : '불가'))
            : '');
}

function floorTransport(data, index) {
  return transportChoices.filter(({ method }) => carryMethods.available(data, index, method));
}

const presentation = new Map([
  [groundCarry, { action: 'groundCarry', illustration: '일반이사', detail: '1층 바로 이동' }],
  ['엘리베이터', { action: 'liftRide', detail: '짐 운반 가능 시' }],
  ['계단', { action: 'stairsOnly', detail: '층수에 따라 계산' }],
  ['사다리차', { action: 'ladder', detail: '경사 레일로 운반' }],
  ['스카이차', { action: 'sky', detail: '작업대로 들어 올림' }],
  ['상담 후 결정', { action: 'unsureTransport', illustration: '상담 후 결정', detail: '운반 추가비 미반영' }],
]);

const transportChoices = carryMethods.methods.map((method) => {
  const option = presentation.get(method);
  return {
    method,
    action: option?.action ?? 'equipment-' + method,
    detail: option?.detail ?? '장비로 운반',
    illustration: option?.illustration ?? option?.action ?? 'cargo',
  };
});

export {
  needsWay,
  hasTransportMethod,
  liftDefaults,
  answerCondition,
  canFinishFloorEdit,
  liftText,
  floorTransport,
  transportChoices,
};
