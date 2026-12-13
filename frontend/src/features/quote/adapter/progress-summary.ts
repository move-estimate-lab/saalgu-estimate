import { transportAnswer } from '../../../entities/address/model/lift-access';
import { names, serviceLabel, truck, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { stopNumbers } from '@move-estimate-lab/quote-domain/estimate-record';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { address } from '../../../entities/address/model/address-labels';
import { inventoryQuantity } from '../../../entities/inventory/model/quantity';
import { inventoryBasis, inventoryReplyText } from '../../../entities/inventory/model/summary';
import { packingAnswerValues } from '../../../entities/inventory/model/packing-check';
import { storageDay } from '../../../entities/schedule/model/requested-time';
import { dateLabel } from '../../../entities/schedule/model/date-label';
import { planSizeLabel } from '../../../entities/plan/model/display';
import type { Preview } from '../../../entities/quote/contracts/preview';
import { pendingCostLabels } from '../../../entities/quote/model/pending-cost';

function answeredConditions(data: EstimateForm, routeInQuestion: boolean) {
  const entries: { label: string; value: string }[] = [];
  function add(label: string, value?: string) {
    if (value) entries.push({ label, value });
  }
  if (data.size === truck && !data.type) add('이사 방식', '용달 · 작은 짐');
  else {
    if (data.size !== truck) add('집 크기', planSizeLabel(data));
    if (data.type) add('이사 방식', serviceLabel(data));
  }
  const storage = hasStorage(data);
  const start = data.date ? dateLabel(data.date) : data.period || (data.dateDeferred ? '미정' : '');
  add(storage ? '맡기는 날' : '이사 일정', storageDay(data, 'pickupTime', start));
  if (storage) {
    const end = data.pickupDate ? dateLabel(data.pickupDate) : data.pickupDeferred ? '미정' : '';
    add('받는 날', storageDay(data, 'deliveryTime', end));
  }
  if (!routeInQuestion) for (const index of stopNumbers) {
    const pending = index ? data.pending : data.originPending;
    if (!data[`a${index}`]) {
      if (pending) add(names[index], '미정');
      continue;
    }
    const method = !pending && !vehicleOnly(data) && transportAnswer(data, index);
    add(names[index], [address(data, index), method].filter(Boolean).join(' · '));
  }
  const count = inventoryQuantity(data.inventory);
  add('옮길 짐', count ? inventoryBasis(data) : inventoryReplyText(data));
  add('잔짐', packingAnswerValues(data).loose);
  return entries;
}

export function progressSummary(data: EstimateForm, price: Preview | null, {reviewing, routeInQuestion}: {reviewing: boolean; routeInQuestion: boolean}) {
  const costs = price && !price.rangeOnly && price.lines.length ? price : null;
  return {
    conditions: reviewing && costs ? [] : answeredConditions(data, routeInQuestion),
    costs,
    excluded: reviewing && price?.rangeOnly ? pendingCostLabels(price, data.inventory) : [],
    welcome: !data.size,
  };
}

export type ProgressSummary = ReturnType<typeof progressSummary>;
