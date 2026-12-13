import type { EstimateContact } from '../../../entities/estimate/model/form';
import type { AccountContact } from '../../account/contracts/login';
import { phoneDigits, phoneOK } from '../../../entities/contact/model/phone';
import { changeContactValue } from '../../../entities/contact/model/verification';

// An absent field has never been entered. An empty string is a customer's edit.
export function applyEntryContact(draft: EstimateContact, profile: AccountContact | null) {
  if (!profile) return false;
  const name = draft.name == null ? profile.name?.trim() : undefined;
  const phone = draft.phone == null ? phoneDigits(profile.phone) : '';
  const hasPhone = phoneOK({ phone });
  if (!name && !hasPhone) return false;
  if (name) {
    changeContactValue(draft, 'name', name);
    draft.nameFromAccount = true;
  }
  if (hasPhone) {
    changeContactValue(draft, 'phone', phone);
    draft.phoneFromAccount = true;
  }
  delete draft.consents;
  return true;
}
