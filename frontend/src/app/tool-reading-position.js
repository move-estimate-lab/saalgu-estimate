import { toolsDialog } from '../features/shell/workspace/tool-host';
import { toolPage, toolPanelsState } from '../features/navigation/model/tool-session';
import { accordion } from '../shared/disclosure/accordion';
import { scrollArea } from '../shared/panels/scroll-area';
import { focusPoint } from '../shared/browser/focus';

let inventoryParent = null;

const inventoryLink = '[data-tool=refineCompare],[data-tool=guideItems]';

export function rememberToolPosition(page) {
  const returning = toolPage === 'inventory' && inventoryParent?.page === page ? inventoryParent : null;
  inventoryParent =
    page === 'inventory' && ['compare', 'guide'].includes(toolPage)
      ? {
          page: toolPage,
          view: accordion.capture(toolsDialog, toolsDialog.querySelector(inventoryLink)),
        }
      : null;
  if (toolPage === 'quote' && page !== 'quote') {
    const trigger = toolsDialog.contains(document.activeElement)
      ? document.activeElement.closest('[data-tool]')
      : null;
    toolPanelsState.costReturn = {
      view: accordion.capture(toolsDialog),
      action: toolPanelsState.costTrigger || trigger?.dataset.tool,
    };
  }
  toolPanelsState.costTrigger = '';
  const restore = page === 'quote' ? toolPanelsState.costReturn : null;
  if (restore) toolPanelsState.costReturn = null;
  return { returning, restore };
}

export function restoreToolPosition(page, { returning, restore }, view) {
  scrollArea(toolsDialog).scrollTop = 0;
  if (returning) {
    const trigger = toolsDialog.querySelector(inventoryLink);
    accordion.resume(toolsDialog, returning.view, trigger);
    if (trigger) return focusPoint(trigger);
  }
  if (restore) {
    accordion.resume(toolsDialog, restore.view);
    const action =
      restore.action === 'savePlan' && toolsDialog.querySelector('[data-tool=savedLibrary]')
        ? 'savedLibrary'
        : restore.action;
    const target = Array.from(toolsDialog.querySelectorAll('.cost-panel [data-tool]')).find(
      (el) => el.dataset.tool === action,
    );
    if (target) return focusPoint(target);
  }
  if (view?.layout) accordion.resume(toolsDialog, view.layout);
  if (view?.returnToComparison) {
    const trigger = toolsDialog.querySelector('[data-tool=side][data-value="' + CSS.escape(view.returnToComparison) + '"]');
    if (trigger) return focusPoint(trigger);
  }
  if (view?.returnToVanPrice) {
    const trigger = toolsDialog.querySelector('[data-tool=previewVan][data-value="' + CSS.escape(view.returnToVanPrice) + '"]');
    if (trigger) return focusPoint(trigger);
  }
  if (view?.returnToGuideButton) {
    const trigger = toolsDialog.querySelector('.panel-footer [data-tool="guide"]');
    if (trigger) return focusPoint(trigger);
  }
  const heading = page === 'guide' ? '.guide-body h2' : '#quoteToolsTitle';
  focusPoint(toolsDialog.querySelector(heading));
}

export function clearToolPosition() {
  inventoryParent = null;
  toolPanelsState.costReturn = null;
  toolPanelsState.costTrigger = '';
}
