import { reconcileStopDraft } from './stop-questions.mjs';
import { stopFields } from './record-projection.mjs';
import { buildingAccess } from './building-access.mjs';
import { homeCarry } from './plan.mjs';
import { floorLevel, floorUnknown, groundCarry, isGroundFloor, norm } from './conditions.mjs';

// A new building field belongs to its stop by default. Shared helpers
// and the private, draft-only comparison baseline are the only exceptions.
const locationKeys = Object.freeze([...stopFields.filter(key => key !== 'helpers'), 'baseline']);

// Keep shared help when changing one address.
function addressKeys(data) {
  return homeCarry(data) ? locationKeys : [...locationKeys, 'helpers'];
}

function clearPlace(d, i) {
  for (const k of addressKeys(d)) delete d[k + i];
}

function replaceStreet(data, index, value, verified = false, site = {}) {
  if (!verified && norm(value) === norm(data['a' + index]) && !(index ? data.pending : data.originPending))
    return false;
  if (!index) {
    delete data.originPending;
    delete data.savedOrigin;
  }
  const previousSite = data['site' + index];
  const changed =
    previousSite?.id && site.id ? previousSite.id !== site.id : norm(value) !== norm(data['a' + index]);
  if (changed) clearPlace(data, index);
  if (data.addressDraft) delete data.addressDraft[index];
  delete data['region' + index];
  data['a' + index] = value;
  if (changed || verified || !previousSite) data['site' + index] = site;
  data['verified' + index] = verified || (!changed && !!data['verified' + index]);
  if (index) data.pending = false;
  return Boolean(changed);
}

function setManualFloor(data, index, value, unknown = false) {
  data['f' + index] = value;
  data['floorSource' + index] = 'manual';
  data['skip' + index] = unknown;
}

function setTransportMethod(data, index, method) {
  if (method === '엘리베이터') buildingAccess.clearRestriction(data, index);
  data['way' + index] = method;
  reconcileStopDraft(data, index);
  if (method && !data['lift' + index]) data['equipmentOnly' + index] = true;
  else delete data['equipmentOnly' + index];
}

export { locationKeys, addressKeys, clearPlace, replaceStreet, setManualFloor, setTransportMethod };

function baseline(data, index) {
  const level = floorUnknown(data['f' + index]) ? '' : norm(floorLevel.label(data['f' + index])).toUpperCase();
  return {
    level,
  };
}

function rememberConditions(data, index) {
  data['baseline' + index] = baseline(data, index);
  delete data['check' + index];
}

function refreshChanges(data, index) {
  if (index === 1 && data.pending) {
    if (data.savedDestination) refreshChanges(data.savedDestination, 1);
    return;
  }
  clearInvalidGroundCarry(data, index);
  const old = data['baseline' + index];
  if (!old) return;
  const current = baseline(data, index);
  if (
    current.level !== old.level &&
    (data['source' + index] === 'customer' ||
      data['source' + index] === 'mixed' ||
      data['way' + index] ||
      data['n' + index])
  )
    data['check' + index] = '층수 변경';
  else delete data['check' + index];
}

function hasCarryAnswer(data, index) {
  const method = data['way' + index];
  if (method === groundCarry) return isGroundFloor(data, index);
  return Boolean(
    method || (data['lift' + index] && (data['lift' + index] !== '있어요' || data['use' + index])),
  );
}

function confirmTransportConditions(data, index) {
  if (hasCarryAnswer(data, index)) rememberConditions(data, index);
}

// A confirmed correction preserves valid transport, including a customer's stairs or lift choice.
function confirmFloorConditions(data, index) {
  refreshChanges(data, index);
  confirmTransportConditions(data, index);
}

function clearInvalidGroundCarry(data, index) {
  if (data['way' + index] !== groundCarry || isGroundFloor(data, index)) return;
  delete data['way' + index];
  delete data['equipmentOnly' + index];
  return true;
}

export {
  hasCarryAnswer,
  rememberConditions,
  refreshChanges,
  confirmTransportConditions,
  confirmFloorConditions,
  clearInvalidGroundCarry,
};
