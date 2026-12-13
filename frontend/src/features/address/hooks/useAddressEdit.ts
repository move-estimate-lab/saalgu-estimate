import { useState, type FormEvent } from 'react';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { addressEdit, confirmAddressEdit, initialStreet, type StreetEntry } from '../../../entities/address/services/address-edit';
import type { PostalSelection } from '../adapter/postal-selection';

export function useAddressEdit(
  estimate: EstimateForm,
  index: StopNumber,
  onApply: (value: EstimateForm) => void,
) {
  const [entry, setEntry] = useState(() => initialStreet(estimate, index));
  const [attempted, setAttempted] = useState(false);
  const result = addressEdit(estimate, index, entry);
  function change(next: StreetEntry) {
    setAttempted(false);
    setEntry(next);
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (result.error) {
      setAttempted(true);
      event.currentTarget.querySelector<HTMLInputElement>('[name=street]')?.focus();
      return;
    }
    const inputs = new FormData(event.currentTarget);
    const unit = inputs.get('unit');
    const location = inputs.get('location');
    confirmAddressEdit({
      data: result.data,
      index,
      unit: typeof unit === 'string' ? unit : undefined,
      location: typeof location === 'string' ? location : undefined,
    });
    onApply(result.data);
  }
  return {
    field: { entry, error: attempted ? result.error : '', previous: result.previous },
    unit: { estimate: result.data, ...result.unit },
    location: result.location,
    region: result.region,
    actions: {
      submit,
      type: (text: string) => change({ text, deferred: false }),
      select: (selection: PostalSelection) => change({ text: selection.address, deferred: false, selection }),
      defer: () => change({ ...entry, deferred: !entry.deferred }),
      restore: () => change({ text: result.previous || '', deferred: false }),
    },
  };
}
