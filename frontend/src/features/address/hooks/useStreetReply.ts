import { useState } from 'react';
import type { StopNumber } from '../../../entities/estimate/model/form';

export type StreetReply = {
  index: StopNumber;
  saved?: string;
  draft?: string;
};

export function useStreetReply(address: StreetReply, onDraft: (value: string) => void) {
  // Empty string is an intentional edit. Only an untouched field inherits the last answer.
  const [value, setValue] = useState(address.draft ?? address.saved ?? '');
  const empty = !value.trim();
  function update(next: string) {
    setValue(next);
    onDraft(next);
  }
  return { value, empty, canDefer: empty || value === address.saved, update };
}
