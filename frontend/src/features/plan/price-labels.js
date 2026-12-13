import { estimate } from '../../entities/quote/preview';
import { band } from '@move-estimate-lab/quote-domain';
import { packingQuoteCandidate } from '../../entities/plan/services/packing-price';

export function staffPriceHint(value, data) {
  return band(estimate(packingQuoteCandidate(data, value)));
}
