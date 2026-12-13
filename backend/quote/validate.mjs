import { floorUnknown, floorValid, unknown } from './conditions.mjs';
import { carryMethods } from './carry.mjs';
import { sizes, truck } from './plan.mjs';
import { hasStorage, isPackingScope } from './service-scope.mjs';
import { dateValid, quoteDate } from './schedule.mjs';
import schema from './estimate-fields.json' with { type: 'json' };
import limits from './estimate-limits.json' with { type: 'json' };

export class InvalidConditions extends Error {}

const workFields = Object.keys(schema.item.answer);
const estimateSizes = new Set([...sizes, truck, unknown]);
const pendingMethods = new Set(['미정', '상담 후 결정']);

export function validateConditions(record, savedDates) {
  if (!record || typeof record !== 'object' || Array.isArray(record)) throw new InvalidConditions('invalid conditions');
  const { inventory = [], distance, date, pickupDate } = record;
  for (const item of inventory) {
    for (const key of workFields) {
      if (item[key] !== undefined && !schema.work.answers.includes(item[key]))
        throw new InvalidConditions('invalid work answer');
    }
    if (schema.work.exclusive.some(group => group.filter(key => item[key]).length > 1))
      throw new InvalidConditions('conflicting work answers');
    if (
      !Number.isInteger(item.count) ||
      item.count < limits.inventory.minCount ||
      item.count > limits.inventory.maxCount
    )
      throw new InvalidConditions('invalid item');
  }
  if (distance && (!Number.isFinite(distance.km) || distance.km < 0 || distance.km > 3000))
    throw new InvalidConditions('invalid distance');
  for (const [key, day] of Object.entries({date, pickupDate})) {
    // Preview may describe an old estimate. A newly submitted/changed day uses the server clock.
    const minimum = savedDates && savedDates[key] !== day ? quoteDate() : '';
    if (day && !dateValid(day, minimum)) throw new InvalidConditions('invalid date');
  }
  if (hasStorage(record) && date && pickupDate && pickupDate < date)
    throw new InvalidConditions('invalid storage schedule');
  if (record.size && !estimateSizes.has(record.size)) throw new InvalidConditions('invalid size');
  const packing = record.storagePacking;
  if (packing && !isPackingScope(packing) && !pendingMethods.has(packing)) throw new InvalidConditions('invalid packing');
  if (
    record.type &&
    !hasStorage(record) &&
    !isPackingScope(record.type) &&
    !pendingMethods.has(record.type)
  )
    throw new InvalidConditions('invalid service');
  for (const i of [0, 1]) {
    const floor = record['f' + i],
      way = record['way' + i];
    if (floor && !floorValid(floor) && !floorUnknown(floor)) throw new InvalidConditions('invalid floor');
    if (way && !carryMethods.recognized(way)) throw new InvalidConditions('invalid transport');
    for (const [field, choices] of Object.entries(schema.stopChoices)) {
      const value = record[field + i];
      if (value != null && value !== '' && !choices.includes(value))
        throw new InvalidConditions('invalid stop answer');
    }
  }
}
