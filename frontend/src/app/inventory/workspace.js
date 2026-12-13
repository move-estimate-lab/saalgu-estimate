import { inventoryTurn } from '../../entities/inventory/model/turns';
import { answerSession } from '../answer-session';
import { reconcileInventoryAnswer } from '../../entities/inventory/model/packing-check';
import { customerPhotoSession } from '../../features/inventory/customer-photos';
import { staffSession } from '../staff-session';
import { inventoryPanel } from './panel-session';
import { awaitPackingAnswer } from '../../features/inventory/controller/packing-reminder';
import { modal } from '../../features/shell/workspace/host-elements';
import { toolsDialog } from '../../features/shell/workspace/tool-host';
import {
  fromComparison,
  toolPage,
  comparisonPath,
  toolPanelsState,
} from '../../features/navigation/model/tool-session';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { consultationDraft } from '../../features/consultation/model/active-draft';
import { truck } from '@move-estimate-lab/quote-domain';
import { continueCargo } from './continue-cargo';
import { inventoryPageReturn } from './page-return';
import { createInventoryEditor } from '../../features/inventory/controller/editor';
import { listenForEditorInputs } from '../../features/inventory/editor-events';
import { createInventoryToolActions } from '../../features/inventory/tool-actions';
export function createInventoryWorkspace({
  advance,
  getPageEstimate,
  save,
  draw,
  closeTools,
  leaveTools,
  openTools,
  refreshPreview,
  pickItem,
}) {
  const staffDraft = () => {
    const panel = staffSession.current?.panel;
    return panel?.section.kind === 'inventory' ? panel : undefined;
  };
  const target = () => staffDraft()?.data ?? answerSession.scope?.data ?? getPageEstimate();
  function update({ beforeReturn = false } = {}) {
    if (staffDraft()) return staffSession.current?.changes.publish();
    if (answerSession.scope) return answerSession.scope.changes.publish();
    save({ beforeReturn });
  }
  const surface = {
    draft: () => inventoryPanel.current,
    photos: () => inventoryPanel.current?.photos ?? staffDraft()?.photoSession ?? customerPhotoSession,
    root: () => (toolPage === 'inventory' ? toolsDialog : document.querySelector('.cargo-picker')),
    items: () => inventoryPanel.current?.state.itemDraft ?? (target().inventory ||= []),
  };
  const editor = createInventoryEditor({
    surface,
    refreshInlineEditor: () => staffSession.current?.changes.publish(),
    pickItem,
    onPageEdit() {
      reconcileInventoryAnswer(target());
      update();
    },
  });
  function confirmItems({ button, value }) {
    const draft = inventoryPanel.current;
    const inCall = questionFlow.sheet === 'call';
    if (!draft || draft.photos.workingPhoto || draft.target !== (inCall ? consultationDraft.data : target()))
      return;
    if (
      !toolPanelsState.inventoryTurn &&
      awaitPackingAnswer(toolsDialog, draft.packing, button?.dataset.packingField, value)
    )
      return;
    if (inCall) {
      return leaveTools(
        () => {
          closeTools();
          if (consultationDraft.data.size === truck) {
            const memo = modal.querySelector('[data-call=cargo]');
            if (memo) memo.value = consultationDraft.data.cargo;
          }
          refreshPreview();
        },
        () => {
          if (!draft.commit()) return false;
          save();
        },
      );
    }
    function commit() {
      if (!draft.commit()) return false;
      update({ beforeReturn: true });
    }
    const reply = inventoryTurn(toolPanelsState.inventoryTurn)?.reply;
    if (reply) {
      return leaveTools(() => {
        closeTools();
        continueCargo(advance, reply);
      }, commit);
    }
    if (toolPanelsState.toolValue || fromComparison()) {
      if (commit() === false) return;
      const path = toolPanelsState.toolValue;
      if (answerSession.scope)
        return fromComparison() ? openTools('compare', comparisonPath) : openTools('guide', path);
      draw(false);
      if (fromComparison()) {
        toolsDialog.returnTo =
          document.querySelector('main [data-tool=compare]') || document.querySelector('.dock-open');
        return openTools('compare', comparisonPath);
      }
      openTools('guide', path);
      toolsDialog.returnTo =
        document.querySelector('main [data-tool=guide]') || document.querySelector('.dock-open');
      return;
    }
    return leaveTools(answerSession.scope ? closeTools : inventoryPageReturn(closeTools, draw), commit);
  }
  return {
    actions: createInventoryToolActions({
      editor,
      confirmItems,
      openInventory: (value, comparison) => openTools('inventory', value, comparison),
    }),
    validCounts: editor.validCounts,
    listen() {
      editor.listenForInventoryChanges();
      listenForEditorInputs({
        panelDraft: surface.draft,
        getPageEstimate: target,
        save: update,
        inventoryItems: editor.inventoryItems,
        refreshItemPrice: editor.refreshItemPrice,
        importPicture: editor.importPicture,
      });
    },
  };
}
