import type { EstimateContact } from '../../estimate/model/form';

// Keep provenance on the draft, including copies used for editing a previous answer.
// Never infer ownership by comparing a manually entered value with the profile.
export function hasAccountDefaults(value: unknown): value is EstimateContact {
  return (
    !!value &&
    typeof value === 'object' &&
    (('nameFromAccount' in value && value.nameFromAccount === true) ||
      ('phoneFromAccount' in value && value.phoneFromAccount === true))
  );
}

export function clearAccountDefaults(draft?: EstimateContact) {
  if (!hasAccountDefaults(draft)) return false;
  if (draft.nameFromAccount) delete draft.name;
  if (draft.phoneFromAccount) delete draft.phone;
  delete draft.nameFromAccount;
  delete draft.phoneFromAccount;
  delete draft.consents;
  delete draft.verification;
  delete draft.demoVerified;
  delete draft.authReset;
  return true;
}
