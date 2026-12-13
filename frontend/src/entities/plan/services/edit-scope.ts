import { truck } from '@move-estimate-lab/quote-domain';
import { hasStorage, readSelection } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../estimate/model/form';
import { normalizedServiceChoice, services } from '../model/catalog';
import { householdChoices } from '../model/service-cards';
import { kitchenPacking } from '../model/kitchen-packing';
import { vanScopeAnswer } from '../model/van-options';

const packingChoices = Object.keys(services).filter((type) => type !== '보관이사');

// A previously answered kitchen question belongs to the packing option even
// while the estimate currently uses a different service.
export function householdScope(estimate: EstimateForm, editing: boolean) {
  const selection = readSelection(estimate);
  const value = selection.packing ||
    normalizedServiceChoice(hasStorage(estimate) ? estimate.storagePacking : estimate.type);
  const kitchen = hasStorage(estimate) || value === '포장이사'
    ? kitchenPacking.read(estimate)
    : normalizedServiceChoice(estimate.serviceDrafts?.staff);
  return { value, cards: householdChoices(editing ? kitchen : undefined) };
}

export function editScopeChoices(estimate: EstimateForm) {
  const { value: packing, cards } = householdScope(estimate, true);
  const van = estimate.size === truck;
  const extra = van ? ['반포장이사', '포장이사'] : packingChoices.filter(value => !cards.some(([type]) => type === value));
  return {
    cards,
    extra: extra.map(value => [value, value, services[value as keyof typeof services] || ''] as const),
    value: van ? vanScopeAnswer(estimate) || packing : packing,
  };
}
