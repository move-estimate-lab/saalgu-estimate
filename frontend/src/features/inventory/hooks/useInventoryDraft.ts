import { createContext, useContext, useSyncExternalStore } from 'react';
import type { InventoryDraft } from '../model/editor';

export const InventoryDraftContext = createContext<InventoryDraft | null>(null);

export function useInventoryDraft() {
  const draft = useContext(InventoryDraftContext);
  if (!draft) throw new Error('짐 편집 패널을 열어 주세요.');
  return draft;
}

// Inline rows are owned by the surrounding case, so they never subscribe
// to changes in a customer panel.
const noSubscription = () => () => {};
const noPrompt = () => null;
export function usePackingPrompt() {
  const packing = useContext(InventoryDraftContext)?.packing;
  return useSyncExternalStore(packing?.subscribe ?? noSubscription, packing?.question ?? noPrompt);
}

export function useInventoryRows() {
  const draft = useContext(InventoryDraftContext);
  const input = useSyncExternalStore(draft?.subscribe ?? noSubscription, draft?.read ?? noPrompt);
  return { draft, input };
}
