import type { EstimateForm, StopNumber } from '../../estimate/model/form';
import { norm, vehicleOnly } from '@move-estimate-lab/quote-domain';
import {
  type PostalSelection,
  acceptStopAddress,
  deferStopAddress,
  previousStopAddress,
  restoreStopAddress,
  streetAddressIssue,
} from '../model/address-answer';
import { unitAddress } from '../model/place';
import { stopAnswers } from './answers';

export interface StreetEntry {
  text: string;
  deferred: boolean;
  selection?: PostalSelection;
}

export function initialStreet(estimate: EstimateForm, index: StopNumber): StreetEntry {
  const deferred = Boolean(index ? estimate.pending : estimate.originPending);
  return { text: deferred ? '' : estimate[`a${index}`] || '', deferred };
}

// Evaluate each candidate against the original stop. A partial keystroke must
// never clear the original building's floor, carrying method or address evidence.
export function addressEdit(estimate: EstimateForm, index: StopNumber, entry: StreetEntry) {
  // The panel already owns an isolated estimate. Street changes replace stop
  // fields, so only the nested address draft needs a copy while typing.
  const source: EstimateForm & { addressDraft?: Partial<Record<StopNumber, string>> } = estimate;
  const data = { ...source, addressDraft: { ...source.addressDraft } };
  const address = entry.text.trim();
  if (entry.deferred) {
    // A district supplied while deferring the destination is still a meaningful answer.
    if (!(index === 1 && estimate.pending)) deferStopAddress(data, index);
  }
  else if (address) {
    restoreStopAddress(data, index);
    acceptStopAddress(data, index, {
      address,
      verified: entry.selection?.verified ?? Boolean(entry.selection),
      site: entry.selection?.site,
    });
  }
  const handoff = vehicleOnly(data);
  const enabled = Boolean(address && !entry.deferred);
  const region = index === 1 && entry.deferred;
  return {
    data,
    previous: previousStopAddress(estimate, index),
    // A vehicle meeting point belongs to the street. A tentative region
    // belongs to a deferred destination. Never commit them as each other.
    location: handoff ? { field: `handoff${index}` as const, value: data[`handoff${index}`], enabled } : undefined,
    region: region ? { field: 'area' as const, value: data.a1 } : undefined,
    unit: { enabled, key: norm(address), visible: !region || handoff },
    error: entry.deferred ? '' : streetAddressIssue(address),
  };
}

export function confirmAddressEdit({
  data, index, unit, location,
}: {
  data: EstimateForm;
  index: StopNumber;
  unit?: string;
  location?: string;
}) {
  if (unit !== undefined && unit.trim() !== unitAddress.text(data, index)) stopAnswers.unit(data, index, unit);
  if (location !== undefined) {
    if (index === 1 && data.pending) stopAnswers.area(data, location.trim());
    else if (vehicleOnly(data)) stopAnswers.handoff(data, index, location);
  }
}
