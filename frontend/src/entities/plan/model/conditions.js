import {
  customerHelpers,
  homeCarry,
  truck,
  vehicleOnly,
} from '@move-estimate-lab/quote-domain';
import { chooseScope, hasStorage, readSelection, setStorage, setCarryHelp as answerHelp } from '@move-estimate-lab/quote-domain/selection';
import { services } from './catalog';
import { scheduleIssue } from '../../schedule/services/schedule-validation';
import { dateValid } from '../../schedule/model/dates';

export function changesMoveKind(data, value) {
  return !!data.size && (data.size === truck) !== (value === truck);
}

function setScale(data, value) {
  // Some van and household options share a rate name, but their scope
  // (including who carries the items) must be chosen on the new itinerary.
  if (changesMoveKind(data, value) && readSelection(data).packing) {
    if (hasStorage(data)) {
      delete data.storagePacking;
      delete data.storageKitchen;
    } else chooseScope(data, '');
  }
  if (data.size === truck) data.savedCargo = data.cargo;
  if (value === truck) data.cargo = data.savedCargo || data.cargo || '';
  else delete data.cargo;
  data.size = value;
  delete data.previousSize;
}

export function hasAnsweredSchedule(data) {
  if (!data.date && !data.period && !data.dateDeferred && !data.later) return false;
  if (hasStorage(data) && !data.pickupDate && !data.pickupDeferred) return false;
  return !scheduleIssue(data);
}

function planReady(data) {
  return (
    !!data.size &&
    !!services[data.type] &&
    !needsHelperAnswer(data) &&
    (data.type !== '포장이사' || !!data.staff) &&
    (dateValid(data.date) || (!data.date && (vehicleOnly(data) || data.dateDeferred || data.later)))
  );
}

function needsHelperAnswer(data) {
  return homeCarry(data) && [0, 1].some((i) => !customerHelpers(data, i));
}

function selectStorageScope(data, value) {
  setStorage(data, true);
  chooseScope(data, value === '미정' ? '상담 후 결정' : value);
}

export { answerHelp, needsHelperAnswer, planReady, selectStorageScope, setScale };
