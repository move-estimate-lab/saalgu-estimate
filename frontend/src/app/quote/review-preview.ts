import { truck } from '@move-estimate-lab/quote-domain';
import type { EstimateForm } from '../../entities/estimate/model/form';
import type { Preview } from '../../entities/quote/contracts/preview';
import type { PreviewState } from '../../features/quote/ui/preview-status';

// A review page survives nested editors. A newly loaded estimate gets a
// different page ID, so a previous customer's prices can never carry over.
type ReviewUpdate = {
  page: string;
  estimate: EstimateForm;
  quote: Preview;
  status: PreviewState;
};

let last: { page: string; scope: string; quote: Preview } | undefined;

export function reviewPreview({ page, estimate, quote, status }: ReviewUpdate) {
  // Never put a previous service's total under a newly selected service.
  const { type, size, staff, storagePacking, storageKitchen, helpers0, helpers1 } = estimate;
  const scope = JSON.stringify([type, size === truck, staff, storagePacking, storageKitchen, helpers0, helpers1]);
  if (status === 'ready') last = { page, scope, quote };
  if (status !== 'pending' || !page || last?.page !== page || last.scope !== scope) return quote;
  const previous = last.quote;
  if (previous.fixedAmount || previous.rangeOnly !== quote.rangeOnly) return quote;
  if (previous.rangeOnly && quote.rangeOnly) {
    const sameOptions = previous.options.length === quote.options.length &&
      previous.options.every((rate, index) => {
        const next = quote.options[index];
        return rate.type === next.type && rate.staff === next.staff && rate.help === next.help;
      });
    return sameOptions ? previous : quote;
  }
  return previous;
}
