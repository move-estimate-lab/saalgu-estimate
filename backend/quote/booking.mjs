import { itemCatalog } from './inventory.mjs';
import { vehicleOnly } from './plan.mjs';
import { floorInfo } from './conditions.mjs';
import { hasStorage } from './service-scope.mjs';
import { recordedDistance } from './distance.mjs';
import { quoteDate } from './schedule.mjs';

// The prototype's fixed tariff charges each published base/unit rate once.
// The range above that rate only applies while pricing facts are unresolved.
export function applyBookingTariff(record, quote) {
  if (quote.rangeOnly || quote.pendingCosts.length || !record.date || record.date < quoteDate()) return quote;
  const distance = recordedDistance(record);
  if (!distance || distance.regional || !['manual', 'map'].includes(distance.source)) return quote;
  if (record.pending || record.originPending || record.rideRequested || record.rideDeferred || record.n0 || record.n1) return quote;
  if (!vehicleOnly(record) && [0, 1].some(i => !floorInfo(record['f' + i]).level)) return quote;
  for (const item of record.inventory || []) {
    const variant = itemCatalog.selected(item);
    const alternatives = variant ? [variant] : itemCatalog.families.get(item.name) || [];
    if (alternatives.some(option => option.requiresSeparateQuote ||
        (!vehicleOnly(record) && option.canDisassemble && !item.selfDisassembly))) return quote;
  }
  if (hasStorage(record) && (!record.pickupDate || record.pickupDeferred)) return quote;
  if (record.type === '포장이사' || record.storagePacking === '포장이사') {
    if (record.largeItemStatus !== '목록이 전부예요' ||
        !(record.looseItemStatus === '없어요' || (record.looseItemStatus === '있어요' && record.looseBoxCount > 0))) return quote;
  }
  return { ...quote, fixedAmount: quote.low, high: quote.low,
    lines: quote.lines.map(line => ({ ...line, high: line.low })) };
}
