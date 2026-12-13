import { buildingAccess, type LiftRestriction } from '@move-estimate-lab/quote-domain/estimate-record';
import { isGroundFloor, vehicleOnly } from '@move-estimate-lab/quote-domain';
import type { EstimateForm, StopNumber } from '../../estimate/model/form';

const restrictions = [
  { value: 'absent', label: '엘리베이터 없음' },
  { value: 'restricted', label: '이삿짐 운반 불가' },
] as const;
export type TransportChoice = string | { restriction: LiftRestriction };
const restrictionAt = buildingAccess.restriction;

function relevant(estimate: EstimateForm, index: StopNumber) {
  return Boolean(
    estimate[`a${index}`] &&
    !(index ? estimate.pending : estimate.originPending) &&
    !vehicleOnly(estimate) &&
    !isGroundFloor(estimate, index),
  );
}

export function canCheckLift(estimate: EstimateForm, index: StopNumber) {
  return (
    relevant(estimate, index) &&
    estimate[`way${index}`] === '상담 후 결정' &&
    !restrictionAt(estimate, index) &&
    estimate[`use${index}`] !== '가능해요'
  );
}

// Only offer a partial answer when returning to an unresolved method, or
// correcting the restriction itself. A restriction never selects paid equipment.
export function liftRestrictions(estimate: EstimateForm, index: StopNumber) {
  if (!relevant(estimate, index)) return [];
  const current = restrictionAt(estimate, index);
  if (!current && estimate[`way${index}`] !== '상담 후 결정') return [];
  return restrictions.map((option) => ({ ...option, selected: option.value === current }));
}

export function transportAnswer(estimate: EstimateForm, index: StopNumber) {
  const method = estimate[`way${index}`];
  if (!relevant(estimate, index)) return method;
  const reason = restrictionAt(estimate, index);
  if (!reason) return method;
  const restriction = reason === 'absent' ? '엘리베이터 없음' : '엘리베이터 운반 불가';
  return [method, restriction].filter(Boolean).join(' · ');
}

export function liftRestrictionLabel(estimate: EstimateForm, index: StopNumber) {
  if (!relevant(estimate, index)) return;
  const reason = restrictionAt(estimate, index);
  if (reason) return reason === 'absent' ? '없음' : '이삿짐 운반 불가';
}
