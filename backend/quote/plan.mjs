import schema from './estimate-fields.json' with { type: 'json' };
import {deferredScope, hasStorage} from './service-scope.mjs';

export const sizes = ['10평 이하', '11~20평', '21~45평', '46평 이상'];

export const truck = '용달(작은 짐)';

const workScope = data => hasStorage(data) ? data.storagePacking : data.type;
export const vehicleOnly = data => workScope(data) === '단순 운송';

export function selectService(data, value) {
  if (data.type === value) return;
  if (hasStorage(data)) data.savedPickup = data.pickupDate;
  delete data.pickupDate;
  if (value === '보관이사') data.pickupDate = data.savedPickup || '';
  data.serviceDrafts ??= {};
  if (data.type === '포장이사') data.serviceDrafts.staff = data.staff;
  if (hasStorage(data)) {
    data.serviceDrafts.deliveryTime = data.deliveryTime;
    delete data.deliveryTime;
    if (data.size !== truck) {
      data.serviceDrafts.storagePickupTime = data.pickupTime;
      delete data.pickupTime;
    }
    data.serviceDrafts.storagePeriod = data.storagePeriod;
    data.serviceDrafts.storagePacking = data.storagePacking;
  }
  delete data.storagePacking;
  delete data.staff;
  delete data.storagePeriod;
  data.type = value;
  delete data.serviceSource;
  if (value === '포장이사') data.staff = data.serviceDrafts.staff || '';
  if (value === '보관이사') {
    if (data.serviceDrafts.deliveryTime !== undefined)
      data.deliveryTime = data.serviceDrafts.deliveryTime;
    if (data.size !== truck && data.serviceDrafts.storagePickupTime !== undefined)
      data.pickupTime = data.serviceDrafts.storagePickupTime;
    // Undefined has not been asked yet. An empty answer means the customer deferred it.
    if (data.serviceDrafts.storagePeriod !== undefined)
      data.storagePeriod = data.serviceDrafts.storagePeriod;
    data.storagePacking = data.serviceDrafts.storagePacking || '';
  }
}

export const homeCarry = data => data.size === truck && workScope(data) === '일반이사';

export const canOfferHelp = data => ['일반이사', '반포장이사'].includes(workScope(data));

export const helpAvailable = '가능(인원 미정)';

export const helperChoices = Object.freeze(schema.stopChoices.helpers);

export function helperAnswer(data, i) {
  const value = customerHelpers(data, i);
  return ['1명', '2명 이상', helpAvailable].includes(value) ? '있음' : value;
}

export function customerHelpers(data, i) {
  const count = data['helpers' + i];
  if (!canOfferHelp(data) || !homeCarry(data) && (!data['a' + i] || i && data.pending) || !helperChoices.includes(count)) return '';
  return count;
}

export function serviceLabel(data) {
  if (deferredScope(data)) return data.size === truck ? '용달 · 운반 미정' : '이사 종류 미정';
  if (homeCarry(data)) {
    const both = helperAnswer(data, 0) === helperAnswer(data, 1);
    const label = both && helperAnswer(data, 0) === '있음' ? '용달 · 함께 운반' : '용달 · 집 안 운반';
    return hasStorage(data) ? label + ' · 보관 포함' : label;
  }
  if (hasStorage(data) && data.storagePacking === '단순 운송') return '차량 운송 · 보관 포함';
  if (data.size === truck && vehicleOnly(data)) return '용달 · 차량만';
  if (vehicleOnly(data)) return '단순 운송 · 함께 상하차';
  if (hasStorage(data) && data.storagePacking && data.storagePacking !== '미정') return data.storagePacking + ' · 보관 포함';
  return data.type;
}
