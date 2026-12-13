import { hasInventoryAnswer, noBulkyItems } from './inventory.mjs';
import { quoteDate } from './schedule.mjs';
import { materializeLegacyEdit } from './legacy-edits.mjs';
import { stopFields, vehicleStopFields } from './record-projection.mjs';
import fields from './estimate-fields.json' with { type: 'json' };
import { buildingAccess } from './building-access.mjs';
import { clearInvalidGroundCarry } from './stop-edits.mjs';
import { floorInfo, floorUnknown } from './conditions.mjs';
import { recordedDistance } from './distance.mjs';
import { discardInactiveChoices } from './stop-questions.mjs';
import { truck, vehicleOnly } from './plan.mjs';
import { hasStorage } from './service-scope.mjs';

const measurementKeys = Object.keys(fields.nested.looseBreakdown);
// Only an explicit count for both groups is a total. Shelves and drawers
// describe the load to a consultant, never a conversion into boxes or money.
export function looseLoad(detail) {
  const { packed, toPack } = detail;
  if (Number.isSafeInteger(packed) && Number.isSafeInteger(toPack)) {
    const count = packed + toPack;
    return count ? { status: '있어요', count } : { status: '없어요' };
  }
  return { status: measurementKeys.some(key => detail[key] > 0) ? '있어요' : '나중에 확인' };
}

export function needsPickupTime(record) {
  const instant = Date.parse(record.time);
  const day = quoteDate(Number.isFinite(instant) ? instant : new Date());
  return (record.size === truck || vehicleOnly(record)) && record.date === day;
}

// The worker can describe removals without receiving private address details or notes.
export function prepareConditions(input, edit) {
  const record = edit ? materializeLegacyEdit(edit, input) : { ...input };
  const removed = new Set();
  const values = {};
  function clear(...keys) {
    for (const key of keys) {
      delete record[key];
      delete values[key];
      removed.add(key);
    }
  }
  function assign(key, value) {
    removed.delete(key);
    values[key] = record[key] = value;
  }

  if (edit) {
    for (const key of Object.keys(input)) if (record[key] == null) removed.add(key);
    for (const [key, value] of Object.entries(record)) {
      if (value !== undefined && JSON.stringify(value) !== JSON.stringify(input[key])) values[key] = value;
    }
  }
  for (const key of fields.trim) {
    if (typeof record[key] === 'string') record[key] = record[key].trim();
  }

  if (!recordedDistance(record)) clear('distance');
  if (record.date) clear('period');
  if (!hasStorage(record) && record.size !== truck && !needsPickupTime(record)) clear('pickupTime');
  if (record.size !== truck) clear('rideRequested', 'rideDeferred');
  else if (record.rideDeferred) clear('rideRequested');
  if (record.size === truck || (hasStorage(record) ? record.storagePacking : record.type) !== '포장이사') {
    if (!noBulkyItems(record)) clear('largeItemStatus');
    clear('looseItemStatus', 'looseBreakdown');
  } else if (record.looseBreakdown) {
    const { status, count } = looseLoad(record.looseBreakdown);
    assign('looseItemStatus', status);
    if (count) assign('looseBoxCount', count);
    else clear('looseBoxCount');
  }
  if (record.looseItemStatus !== '있어요') clear('looseBoxCount');
  if (hasInventoryAnswer(record)) clear('inventoryDeferred');
  if (hasStorage(record)) {
    assign('pickupDeferred', Boolean(record.pickupDeferred));
    clear('legacyStorage');
    if (record.storagePacking !== '포장이사') clear('storageKitchen');
  } else {
    clear('pickupDate', 'pickupDeferred', 'deliveryTime', 'storagePacking', 'storagePeriod', 'storageKitchen');
  }
  if (record.type !== '포장이사') clear('staff');
  if (record.size !== truck) clear('cargo');

  for (const i of [0, 1]) {
    if (vehicleOnly(record)) {
      for (const key of stopFields) if (!vehicleStopFields.has(key)) clear(key + i);
    } else {
      clear('handoff' + i);
    }
    if (!Object.values(record['evidence' + i] || {}).includes('building')) clear('recordAsOf' + i);
    if (floorUnknown(record['f' + i])) {
      assign('skip' + i, true);
      clear('f' + i);
    }
    // An older client may submit an elevator request alongside a later
    // restriction. Preserve the building fact and leave the method open.
    if (clearInvalidGroundCarry(record, i) || (record['way' + i] === '엘리베이터' && buildingAccess.restriction(record, i)))
      clear('way' + i, 'equipmentOnly' + i);
    discardInactiveChoices(record, i, clear);
    if (!vehicleOnly(record) && record['a' + i] && !(i && record.pending))
      assign('levelInfo' + i, floorInfo(record['f' + i]));
  }
  return { record, removed: [...removed], values };
}

export function prepareEstimate(input) {
  return prepareConditions(input).record;
}
