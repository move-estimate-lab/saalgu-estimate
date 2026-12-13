import { useState, type FormEvent } from 'react';
import type { LooseBreakdown } from '@move-estimate-lab/quote-domain/estimate-record';
import { looseCounts, type LooseCounts, type CountKey } from '../model/loose-counts';

type Listener = (detail: LooseBreakdown) => void;
export function useLooseCounts(detail?: LooseBreakdown, onChange?: Listener) {
  const [draft, setDraft] = useState(() => looseCounts.begin(detail));
  const [empty, setEmpty] = useState(false);
  function write(next: LooseCounts) {
    setEmpty(false);
    setDraft(next);
    onChange?.(looseCounts.measurements(next));
  }
  return {
    draft, empty,
    entry: {
      mode: (mode: LooseCounts['mode']) => write({ ...draft, mode }),
      change: (key: CountKey, delta: 1 | -1) => write(looseCounts.step(draft, key, delta)),
      write: (key: CountKey, raw: string) => write(looseCounts.write(draft, key, raw)),
    },
    apply(event: FormEvent<HTMLFormElement>, onApply: Listener) {
      event.preventDefault();
      const detail = looseCounts.measurements(draft);
      if (!Object.keys(detail).length) {
        setEmpty(true);
        event.currentTarget.querySelector<HTMLInputElement>('input')?.focus();
        return;
      }
      onApply(detail);
    },
  };
}
