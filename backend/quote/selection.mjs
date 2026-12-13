import {helpAvailable, helperAnswer, selectService, truck} from './plan.mjs';

import {hasStorage, isPackingScope, readSelection} from './service-scope.mjs';
export {deferredScope, hasStorage, readSelection} from './service-scope.mjs';

export function setStorage(record, enabled) {
  const current=readSelection(record);
  if(enabled===current.storage) return;
  if(enabled) {
    const kitchen=record.staff;
    selectService(record,'보관이사');
    record.storagePacking=current.packing || '미정';
    record.storageKitchen=current.packing==='포장이사' ? kitchen : undefined;
  } else {
    const kitchen=record.storageKitchen;
    selectService(record,current.packing || '상담 후 결정');
    if(current.packing==='포장이사') record.staff=kitchen || record.serviceDrafts?.staff || '';
    delete record.storageKitchen;
  }
}

export function chooseScope(record, scope) {
  if(scope==='보관이사') return setStorage(record,true);
  if(hasStorage(record) && (isPackingScope(scope) || scope==='상담 후 결정')) {
    record.storagePacking=scope==='상담 후 결정' ? '미정' : scope;
    if(scope==='포장이사') record.storageKitchen ||= record.serviceDrafts?.staff || '필요해요';
    return;
  }
  selectService(record,scope);
}

export function applyQuestionScope(data, type, edit) {
  const keepKitchen = edit && data.type === type && data.staff;
  chooseScope(data, type);
  if (data.type === '포장이사' && !keepKitchen && !(edit?.serviceOnly && data.staff)) {
    data.staff = '필요해요';
  }
}

// Compare the same choices that a customer can actually apply. In particular,
// transport by one driver and transport with an extra mover share a tariff type.
export const vanScopes = Object.freeze([
  Object.freeze({key: 'vehicle', type: '단순 운송'}),
  Object.freeze({key: 'together', type: '일반이사', help: '있음'}),
  Object.freeze({key: 'crew', type: '일반이사', help: '없음'}),
]);

export const householdScopes = Object.freeze([
  Object.freeze({type: '포장이사', staff: '필요해요'}),
  Object.freeze({type: '반포장이사'}),
  Object.freeze({type: '일반이사'}),
]);

export function setCarryHelp(record, answer) {
  for (const i of [0, 1]) {
    if (helperAnswer(record, i) === answer) continue;
    record['helpers' + i] = answer === '있음' ? helpAvailable : answer;
  }
}

export function applyRateScope(record, option) {
  chooseScope(record, option.type);
  if (record.size === truck && option.type === '일반이사' && option.help)
    setCarryHelp(record, option.help);
  if (option.type === '포장이사' && option.staff)
    record[hasStorage(record) ? 'storageKitchen' : 'staff'] = option.staff;
}
