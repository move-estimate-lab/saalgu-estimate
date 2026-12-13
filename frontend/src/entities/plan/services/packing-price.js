import { band } from '@move-estimate-lab/quote-domain';
import { chooseScope } from '@move-estimate-lab/quote-domain/selection';
import { kitchenPacking } from '../model/kitchen-packing';

export function packingQuoteCandidate(plan, answer) {
  const candidate = structuredClone(plan);
  chooseScope(candidate, '포장이사');
  kitchenPacking.write(candidate, answer);
  return candidate;
}

export function packingPriceLabel(plan, estimate) {
  const requested = kitchenPacking.applies(plan) ? kitchenPacking.read(plan) : plan.serviceDrafts?.staff;
  if (requested === '필요해요') return '주방 짐·옷 포장과 새집 정리 포함';
  const full = estimate(packingQuoteCandidate(plan, '필요해요'));
  return (
    (requested === '상담 후 결정' ? '주방·옷 포장비 제외' : '주방·옷은 직접 포장') +
    ' · 맡기면 ' +
    band(full)
  );
}
