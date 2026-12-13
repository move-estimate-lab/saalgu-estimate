import { applyQuestionScope, hasStorage, setStorage } from './selection.mjs';
import {
  clearPlace,
  replaceStreet,
  setManualFloor,
  setTransportMethod,
  confirmFloorConditions,
  confirmTransportConditions,
} from './stop-edits.mjs';
import { writeMoveDate, writePickupDate } from './schedule.mjs';
import { isLocalityQuery } from './locality.mjs';

// Earlier clients sent partial labelled answers; a type value encoded the service discriminator.
// Translate those commands in dependency order and apply explicit refinements after each choice.
export function materializeLegacyEdit({ previous, fields }, proposed) {
  const record = { ...previous };
  const names = new Set(fields);
  const write = (key, handle) => {
    if (names.delete(key)) handle(proposed[key]);
  };
  write('size', (value) => {
    record.size = value;
  });
  write('type', (value) => {
    if (hasStorage(record) && value !== '보관이사') setStorage(record, false);
    applyQuestionScope(record, value, { serviceOnly: true });
  });
  write('storagePacking', (value) => {
    if (hasStorage(record))
      applyQuestionScope(record, value === '미정' ? '상담 후 결정' : value, { serviceOnly: true });
  });
  for (const i of [0, 1]) {
    write('a' + i, (value) => {
      if (!value) {
        clearPlace(record, i);
        record[i ? 'pending' : 'originPending'] = true;
      } else {
        const changed = replaceStreet(record, i, value);
        if (changed && isLocalityQuery(value)) record['region' + i] = true;
      }
    });
    write('f' + i, (value) => {
      setManualFloor(record, i, value);
      confirmFloorConditions(record, i);
    });
    write('way' + i, (value) => {
      setTransportMethod(record, i, value);
      confirmTransportConditions(record, i);
    });
    delete record['baseline' + i];
  }
  write('date', (value) => writeMoveDate(record, value));
  write('period', (value) => {
    if (!(fields.includes('date') && proposed.date)) writeMoveDate(record, '', false, value);
  });
  write('pickupDate', (value) => writePickupDate(record, value));
  for (const key of names) record[key] = proposed[key];
  delete record.serviceDrafts;
  delete record.savedPickup;
  delete record.calendarPeriodDraft;
  return record;
}
