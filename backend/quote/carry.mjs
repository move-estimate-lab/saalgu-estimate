import { floorInfo, floorLevel, floorValid, groundCarry, isGroundFloor, names } from './conditions.mjs';
import { tariff } from './tariff.mjs';

// The validated methods and both editors use this order. An equipment rate
// adds an option without maintaining another list in the worker or the app.
const methods = Object.freeze([
  groundCarry, '엘리베이터', '계단', ...Object.keys(tariff.equipment.base), '상담 후 결정',
]);
const recognized = method => method === '미정' || methods.includes(method);
const decided = method => Boolean(method && method !== '미정' && method !== '상담 후 결정');
const available = (data, index, method) => method !== groundCarry || isGroundFloor(data, index);

const pendingLabel = place => place + ' 계단·사다리차 등 운반 추가비 미포함';

export const carryMethods = { methods, recognized, decided, available, pendingLabel };

// Quote a single stop. A known equipment base can coexist with a pending
// charge. A reference to an equipment option is not a dispatch guarantee.
export function carryAtStop(data, { stop, place = names[stop], method = data['way' + stop] }) {
  if (stop === 1 && data.pending) return { pending: place + ' 운반 조건', reason: 'address' };
  const floor = data['f' + stop];
  const { level, kind } = floorInfo(floor);
  const { equipment, stairs } = tariff;
  const counted = Number.isInteger(level);
  const needsAssessment = !counted && floorValid(floor);
  if (Object.hasOwn(equipment.base, method)) {
    const extraFloors = counted ? Math.max(0, level - equipment.includedFloors) : 0;
    const low = equipment.base[method] + extraFloors * equipment.perFloor;
    return {
      charge: { label: place + ' ' + method, low, high: low + equipment.margin, summary: method },
      ...(!counted && {
        pending: place + (needsAssessment ? ' ' + floorLevel.label(floor) + ' 장비 추가비 확인' : ' 장비 사용 층수'),
        reason: needsAssessment ? 'equipment-access' : 'floor',
      }),
    };
  }
  if (method === groundCarry && isGroundFloor(data, stop))
    return { charge: { label: place + ' ' + groundCarry, low: 0 } };
  if (method === '계단') {
    if (isGroundFloor(data, stop) || needsAssessment)
      return { pending: place + ' ' + floorLevel.label(floor) + ' 계단 구간 확인 후 추가비 결정', reason: 'stairs-access' };
    if (!counted) return { pending: place + ' 계단 운반 층수', reason: 'floor' };
    const count = kind === '지하층' ? level : level - 1;
    return {
      charge: {
        label: place + ' 계단 운반', summary: '계단 운반',
        low: count * stairs.low, high: count * stairs.high,
      },
    };
  }
  if (method === '엘리베이터' || (!method && data['use' + stop] === '가능해요'))
    return { charge: { label: place + ' 엘리베이터 운반', low: 0 } };
  return { pending: pendingLabel(place), reason: 'method' };
}
