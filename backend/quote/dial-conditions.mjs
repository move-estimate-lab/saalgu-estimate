import { handoffFields } from './record-projection.mjs';
import { prepareEstimate } from './prepare.mjs';

// Only the consented condition snapshot travels. No account or receipt data.
export function dialConditions(input) {
  return handoffFields(prepareEstimate(input));
}
