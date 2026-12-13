import type { EstimateForm, StopNumber } from '../../estimate/model/form';
import { norm } from '@move-estimate-lab/quote-domain';
import { isLocalityQuery } from '@move-estimate-lab/quote-domain/estimate-record';
import { deferOrigin, setAddress, toggleDestination } from './place';

export type AddressDraft = EstimateForm & {
  addressDraft?: Partial<Record<StopNumber, string>>;
  area?: string;
  quickPending?: boolean;
  savedOrigin?: EstimateForm;
  savedDestination?: EstimateForm;
};

export type PostalSelection = {
  address: string;
  verified?: boolean;
  site: { id: string; name: string; multi: boolean; source?: 'civic' | 'public-directory' };
};

type AddressAnswer = {
  address: string;
  verified?: boolean;
  region?: boolean;
  site?: EstimateForm['site0'];
};

export function streetAddressIssue(value: string) {
  return value.trim() ? '' : '주소를 적어 주세요.';
}

export function clearAddressQuery(data: AddressDraft, index: StopNumber) {
  delete data.addressDraft?.[index];
}

export function previousStopAddress(data: AddressDraft, index: StopNumber) {
  if (index === 0 && data.originPending) return data.savedOrigin?.a0;
  if (index === 1 && data.pending) return data.savedDestination?.a1;
}

export function restoreStopAddress(data: AddressDraft, index: StopNumber) {
  if (!previousStopAddress(data, index)) return;
  if (index === 1) {
    toggleDestination(data);
  } else {
    Object.assign(data, data.savedOrigin);
    delete data.savedOrigin;
    delete data.originPending;
  }
}

// A selected street replaces a deferred stop. Editing the same street preserves its building answers.
export function acceptStopAddress(
  data: AddressDraft,
  index: StopNumber,
  { address, site, verified = false, region }: AddressAnswer,
) {
  const street = address.trim();
  if (streetAddressIssue(street)) return false;
  if (index === 1 && data.pending) toggleDestination(data);
  else restoreStopAddress(data, index);
  if (verified || norm(street) !== norm(data[`a${index}`]) || (index === 0 && data.originPending)) {
    setAddress(data, index, street, verified, site);
    if (!verified && (region ?? isLocalityQuery(street))) data[`region${index}`] = true;
  }
  clearAddressQuery(data, index);
  return true;
}

export function deferStopAddress(data: AddressDraft, index: StopNumber) {
  if (index === 0) {
    deferOrigin(data);
    return;
  }
  if (!data.pending) toggleDestination(data);
  data.a1 = data.area = '';
  clearAddressQuery(data, 1);
  data.quickPending = true;
}
