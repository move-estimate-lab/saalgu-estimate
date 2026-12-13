import type { LooseBreakdown } from '@move-estimate-lab/quote-domain/estimate-record';
import { roomMeasures } from '../../../entities/inventory/model/loose-items';

export type LooseCounts = { mode: 'boxes' | 'room'; values: LooseBreakdown };
export type CountKey = keyof LooseBreakdown;

function beginCounts(detail: LooseBreakdown = {}): LooseCounts {
  return { mode: detail.toPack !== undefined ? 'boxes' : 'room', values: { ...detail } };
}
function minimum(key: CountKey) { return key === 'packed' || key === 'toPack' ? 0 : 1; }

function updateCount(draft: LooseCounts, key: CountKey, raw: string) {
  const values = { ...draft.values };
  if (!raw) delete values[key];
  else if (/^\d+$/.test(raw) && Number.isSafeInteger(Number(raw))) {
    if (Number(raw) < minimum(key)) delete values[key];
    else values[key] = Number(raw);
  } else return draft;
  if (!Number.isSafeInteger((values.packed || 0) + (values.toPack || 0))) return draft;
  return { ...draft, values };
}

function adjustCount(draft: LooseCounts, key: CountKey, delta: 1 | -1) {
  const value = (draft.values[key] ?? 0) + delta;
  return updateCount(draft, key, value < minimum(key) ? '' : String(value));
}

// A switch keeps the unsaved input in the other tab. Never send two
// descriptions of the remaining load or convert shelves to boxes.
function measuredLoad({mode, values}: LooseCounts) {
  const result: LooseBreakdown = {};
  if (values.packed !== undefined) result.packed = values.packed;
  if (mode === 'boxes' && values.toPack !== undefined) result.toPack = values.toPack;
  if (mode === 'room') for (const {key} of roomMeasures) if (values[key]) result[key] = values[key];
  return result;
}

export const looseCounts = {
  begin: beginCounts,
  write: updateCount,
  step: adjustCount,
  measurements: measuredLoad,
};
