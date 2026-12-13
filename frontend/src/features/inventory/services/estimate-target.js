import { applyPackingAnswers, reconcileInventoryAnswer, writeCargoNote } from '../../../entities/inventory/model/packing-check';
import { truck } from '@move-estimate-lab/quote-domain';
import { vanComparisonDraft } from '../../../entities/plan/model/van-options';

export function inventoryEstimateTarget(target, { comparing, allRates, option, service }) {
  const candidate = comparing && target.size === truck && !allRates ? vanComparisonDraft(target, option) : target;
  return service ? { ...candidate, type: service.split('/').at(-1) } : candidate;
}

// Both the preview and each confirmed destination receive exactly the same
// packing answers. The price projection will redact the free-text memo.
export function writeInventoryAnswer(destination, { items, packing, memo }) {
  destination.inventory = items;
  applyPackingAnswers(destination, packing);
  reconcileInventoryAnswer(destination);
  if (packing.size === truck) writeCargoNote(destination, memo);
}
