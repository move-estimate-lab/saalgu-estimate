import { priceEstimate } from '@move-estimate-lab/quote-domain';
import { quoteDate } from '@move-estimate-lab/quote-domain/estimate-record';

// Offline and simulated choices use a range. Only the server can return a bookable amount.
export function estimatedQuote(data: object) {
  return { ...priceEstimate(data), quotedOn: quoteDate() };
}
