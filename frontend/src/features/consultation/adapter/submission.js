import { contactFields } from '@move-estimate-lab/quote-domain/intake';
import { submittedConditions } from '../../../entities/estimate/adapter/submitted-conditions';

// Never extend a request with arbitrary UI or local recovery state.
export function submission(draft) {
  const record = submittedConditions(draft);
  for (const key of contactFields) {
    if (draft[key] !== undefined) record[key] = structuredClone(draft[key]);
  }
  return record;
}
