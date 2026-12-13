import { truck } from '@move-estimate-lab/quote-domain';
import type { InventoryDraft } from './editor';
import type { InventoryTarget } from '../../../entities/inventory/model/types';

export function panelEditorView(draft: InventoryDraft, surface: 'panel' | 'answer' | 'work' | 'consultation') {
  return {
    target: draft.target,
    surface,
    items: draft.state.itemDraft,
    cargo: draft.target.size === truck ? draft.state.cargoDraft : undefined,
    syncItems: draft.syncItems,
    syncCargo: draft.syncCargo,
  };
}

export function inlineEditorView(target: InventoryTarget) {
  return {
    target,
    surface: 'page' as const,
    items: target.inventory ?? [],
    cargo: target.size === truck ? target.cargo || '' : undefined,
  };
}

export type InventoryEditorView = ReturnType<typeof panelEditorView> | ReturnType<typeof inlineEditorView>;
