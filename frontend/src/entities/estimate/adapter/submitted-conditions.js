import { estimateConditions, prepareEstimate } from '@move-estimate-lab/quote-domain/estimate-record';

// Normalize the draft before projecting it: the intake timestamp is needed to interpret same-day pickup.
export function submittedConditions(draft) {
  return estimateConditions(prepareEstimate(draft));
}
