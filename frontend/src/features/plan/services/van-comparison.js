import { inventoryQuantity } from '../../../entities/inventory/model/quantity';
import { homeCarry, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { selectedVanOption, vanComparisonDraft, vanOptions } from '../../../entities/plan/model/van-options';
import { carryCostSummary } from '../../../entities/quote/model/charges';
import { inventoryBasis } from '../../../entities/inventory/model/summary';

export function vanRateSelection(data, key) {
  const current = homeCarry(data) || vehicleOnly(data);
  const activeKey = selectedVanOption(data)?.key;
  const selected = key || (current ? activeKey || 'current' : '');
  const candidate = vanComparisonDraft(data, selected);
  return { current, selected, candidate, key, activeKey };
}

export function vanRateSummary(data, { current, selected, candidate, key, activeKey }, q) {
  const saved = !key || (current && activeKey === selected);
  const count = inventoryQuantity(data.inventory || []);
  const { exclusion, included } = carryCostSummary(candidate, q);
  const basis = [count ? inventoryBasis(data) + ' 반영' : '짐 반영 전'];
  if (included) basis.push(included);
  const option = vanOptions.find((item) => item.key === selected);
  return { saved, count, exclusion, basis, option };
}
