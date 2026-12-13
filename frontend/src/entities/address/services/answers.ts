import type { EstimateForm, StopNumber } from '../../estimate/model/form';
import {
  buildingAccess,
  confirmFloorConditions,
  confirmTransportConditions,
  refreshChanges,
  setManualFloor,
  setTransportMethod,
  stopChoices,
  type StopChoiceAnswer,
} from '@move-estimate-lab/quote-domain/estimate-record';
import { availableTransport } from '../model/transport-options';
import { inferUnitFloor } from '../model/floor';
import { unitAddress } from '../model/place';
import { answerCondition } from '../model/transport';
import { liftRestrictions, type TransportChoice } from '../model/lift-access';

function recordRestriction(data: EstimateForm, index: StopNumber, answer: Exclude<TransportChoice, string>) {
  const option = liftRestrictions(data, index).find(({ value }) => value === answer.restriction);
  if (!option) return false;
  if (option.selected) buildingAccess.clearRestriction(data, index);
  else {
    answerCondition(data, index, 'lift', answer.restriction === 'absent' ? '없어요' : '있어요');
    if (answer.restriction === 'restricted') answerCondition(data, index, 'use', '불가능해요');
  }
  setTransportMethod(data, index, data[`way${index}`] || '상담 후 결정');
  confirmTransportConditions(data, index);
  return true;
}

// Typing a partial room number must not invalidate transport recorded for its final floor.
function editUnit(data: EstimateForm, index: StopNumber, address: string) {
  unitAddress.update(data, index, address.trim());
  return inferUnitFloor(data, index);
}

function confirmUnitFloor(data: EstimateForm, index: StopNumber, originalFloor?: string) {
  if ((data[`f${index}`] || '') !== (originalFloor || '')) confirmFloorConditions(data, index);
}

const stopAnswers = {
  unit(data: EstimateForm, index: StopNumber, address: string) {
    const originalFloor = data[`f${index}`];
    const changed = editUnit(data, index, address);
    confirmUnitFloor(data, index, originalFloor);
    return changed;
  },
  floor(data: EstimateForm, index: StopNumber, value: string, unknown = false) {
    setManualFloor(data, index, value, unknown);
    refreshChanges(data, index);
  },
  transport(data: EstimateForm, index: StopNumber, method: TransportChoice) {
    if (typeof method !== 'string') return recordRestriction(data, index, method);
    if (!availableTransport(data, index).some((choice) => choice.method === method)) return false;
    setTransportMethod(data, index, method);
    confirmTransportConditions(data, index);
    return true;
  },
  equipment: answerCondition,
  choice(data: EstimateForm, { field, index, intent }: Omit<StopChoiceAnswer, 'value'>, value: string) {
    return stopChoices.choose(data, { field, index, value, intent });
  },
  note(data: EstimateForm, index: StopNumber, value: string) {
    data[`n${index}`] = value.trim();
  },
  handoff(data: EstimateForm, index: StopNumber, value: string) {
    data[`handoff${index}`] = value.trim();
  },
  area(data: EstimateForm & { area?: string }, value: string) {
    data.a1 = data.area = value;
  },
};
export { confirmUnitFloor, editUnit, stopAnswers };
