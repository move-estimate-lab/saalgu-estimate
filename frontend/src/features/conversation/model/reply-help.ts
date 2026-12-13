import { unknown } from '@move-estimate-lab/quote-domain';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { itemTip, preparationHelp, workTip, type CheckTip } from '../../../entities/estimate/model/preparation-help';
import { canCheckLift } from '../../../entities/address/model/lift-access';
import { missingSpecification } from '../../../entities/inventory/model/missing-specification';
import { stopPrompts } from '../../../entities/address/model/stop-prompts';

// Keep help with its answer. Offer the same building check only once per route.
export function replyHelp(data: EstimateForm, id: string): CheckTip | undefined {
  if (id === 'size' && data.size === unknown) return preparationHelp.size;
  if (id === 'carry0' && canCheckLift(data, 0)) return preparationHelp.lift;
  if (id === 'carry1' && canCheckLift(data, 1) && !canCheckLift(data, 0))
    return preparationHelp.lift;
  const tip = stopPrompts.replyTip(data, id);
  if (tip) return tip;
  if (id === 'pickupDate' && (!data.date || !data.pickupDate)) return preparationHelp.storage;
  if (id === 'itemWork') return workTip(data.inventory);
  if (id === 'cargo') {
    const item = data.inventory?.find(missingSpecification);
    if (item) return itemTip(item.name, !!item.sizeOnly);
  }
}
