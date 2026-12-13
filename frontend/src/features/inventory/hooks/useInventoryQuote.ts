import { useSyncExternalStore } from 'react';
import { useEstimatePreview } from '../../../entities/quote/hooks/useEstimatePreview';
import { useInventoryDraft } from './useInventoryDraft';
import { inventoryPriceSummary } from '../services/price-summary';
import type { InventoryTarget } from '../../../entities/inventory/model/types';

export function useInventoryQuote(target: InventoryTarget, answering = false) {
  const draft = useInventoryDraft();
  const { packing: packingDraft } = draft;
  const { valid } = useSyncExternalStore(draft.subscribe, draft.read);
  useSyncExternalStore(packingDraft.subscribe, packingDraft.read);
  const candidate = draft.preview(target);
  const { quote, status, retry } = useEstimatePreview(candidate, valid);
  return {
    valid,
    summary: inventoryPriceSummary(candidate, candidate.inventory ?? [], quote, answering),
    status,
    retry,
  };
}
