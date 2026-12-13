import { inventoryTurn, type InventoryTurn } from '../../../entities/inventory/model/turns';
import type { InventoryDraft } from '../model/editor';
import { workEditorRows } from '../../../entities/inventory/model/handling';
import { panelEditorView } from '../model/editor-view';
import { itemPanelAction } from '../services/panel-action';
import { inventoryEstimateTarget } from '../services/estimate-target';

type Visit = {
  inCall: boolean;
  turn?: InventoryTurn;
  revisiting: boolean;
  comparison: { comparing: boolean; allRates: boolean; option: string; service: string };
};

export function inventoryPanelView(draft: InventoryDraft, { inCall, turn, revisiting, comparison }: Visit) {
  const visit = inventoryTurn(turn);
  const work = visit?.editor === 'work';
  const surface = inCall ? 'consultation' : work ? 'work' : turn ? 'answer' : 'panel';
  const editor = panelEditorView(draft, surface);
  const mode = surface === 'work' || surface === 'answer' ? surface : 'list';
  const workItems =
    work && visit.reply
      ? workEditorRows({ estimate: editor.target, draft: editor.items, revisiting })
      : editor.items;
  const action = itemPanelAction({
    inCall,
    work,
    answering: Boolean(turn),
    comparing: comparison.comparing,
    recommendation: Boolean(comparison.service),
  });
  return {
    editor,
    mode,
    workItems,
    action,
    priceTarget: inventoryEstimateTarget(editor.target, comparison),
  } as const;
}

export type InventoryPanelView = ReturnType<typeof inventoryPanelView>;
