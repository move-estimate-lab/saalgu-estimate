import { answerSession } from './answer-session';
import { resumeChatQuestion } from '../features/conversation/return-to-question';
import { rememberToolPosition, restoreToolPosition, clearToolPosition } from './tool-reading-position';
import { panelBackAction } from '../features/navigation/services/panel-back';
import { toolsDialog, mountToolHost } from '../features/shell/workspace/tool-host';
import { panelLayout } from '../features/shell/panel-layout';
import { estimateToolPanels } from './estimate-tool-panels';
import {
  toolPage,
  toolPanelsState,
  setComparisonPath,
  selectTool,
  comparisonPath,
} from '../features/navigation/model/tool-session';
import { panelTransition } from '../shared/panels/panel-transition';
import { fromComparison } from '../features/navigation/model/tool-session';
import { d } from '../features/estimate/model/draft';
import { createElement } from 'react';
import { ActionIcon } from '../shared/ui/ActionIcon';
import { questionFlow } from '../features/navigation/model/question-flow';
import { vanPreviewKey } from '../features/navigation/services/van-preview';
import { toolHistory } from './tool-history';
import { accordion } from '../shared/disclosure/accordion';
import { modal } from '../features/shell/workspace/host-elements';
import { navigationState } from '../features/navigation/model/interaction';
import { returnSelector } from '../features/navigation/controller/focus';
import { focusPoint } from '../shared/browser/focus';
import { issuedShare } from '../features/library/model/issued-link';
import { scheduleStepHint } from './navigation/dock';
import { releasePanel } from '../shared/ui/root';
import { pageHistory } from '../features/navigation/model/history-state';

function toolError(message) {
  const el = toolsDialog.querySelector('[role=alert]');
  if (el) el.textContent = message;
}

// Move only as far as needed to show the retry action and its message under the sticky title.
function paintTools({ guideQuestionChanged = false, preserveFrame = false } = {}) {
  const previousTop = panelLayout.scrollArea(toolsDialog).scrollTop;
  const panel = estimateToolPanels[toolPage];
  const content = panel.render();
  const frame = typeof panel.frame === 'function' ? panel.frame() : panel.frame || 'fit';
  const anchored = frame.startsWith('anchored') && toolsDialog.dataset.frame?.startsWith('anchored');
  panelTransition.change(toolsDialog, toolPage, { force: guideQuestionChanged, resize: !anchored });
  toolsDialog.dataset.page = toolPage;
  toolsDialog.dataset.frame = frame;
  const action = panelBackAction({
    page: toolPage, parentPage: history.state?.toolPath?.at(-2)?.page, size: d.size, vanRateView: toolPanelsState.vanRateView, value: toolPanelsState.toolValue,
    inCall: questionFlow.sheet === 'call', fromComparison: fromComparison(), costReturn: toolPanelsState.costReturn,
  });
  const back = action && { ...action, icon: createElement(ActionIcon, { name: action.icon }) };
  panelLayout.mountFrame(toolsDialog, {
    kind: 'tool',
    title: panel.title,
    back: toolPanelsState.inventoryTurn ? undefined : back,
    content,
    closeLabel: fromComparison() ? '취소' : '닫기',
  }, { preserveFrame });
  panelLayout.scrollArea(toolsDialog).scrollTop = previousTop;
}

function openTools(page, value = '', comparison = null) {
  return showTool({ page, value, comparison });
}

// A new reply advances the conversation. Revising an earlier reply stays on
// the current question, even when the user entered via a nested tool.
export function openInventoryTurn(inventoryTurn, pendingItems) {
  return showTool({ page: 'inventory', value: '', comparison: null, inventoryTurn }, null, pendingItems);
}

function showTool(route, restored = null, pendingItems = undefined) {
  const { page, value, comparison: returnToComparison, inventoryTurn } = route;
  if (
    !restored &&
    !toolHistory.enter(
      route,
      toolsDialog.open
        ? {
            layout: accordion.capture(toolsDialog),
            returnToComparison: page === 'side' && toolPage === 'library' ? value : '',
            returnToVanPrice: page === 'compare' && toolPage === 'compare' ? vanPreviewKey(value) : '',
            returnToGuideButton: page === 'guide' && (toolPage === 'compare' || toolPage === 'roles'),
            previewKey: toolPanelsState.previewKey,
            vanRateView: toolPanelsState.vanRateView,
          }
        : null,
    )
  )
    return;
  const position = rememberToolPosition(page);
  const cameFromComparison = fromComparison();
  if (toolPage !== page) estimateToolPanels[toolPage]?.leave?.();
  setComparisonPath(returnToComparison);
  const guideQuestionChanged = page === 'guide' && toolPage === page && toolPanelsState.toolValue !== value;
  selectTool(page, value, inventoryTurn);
  estimateToolPanels[page].enter?.({ value, cameFromComparison, view: restored?.toolView, pendingItems });
  paintTools({ guideQuestionChanged });
  if (!toolsDialog.open) {
    toolsDialog.returnTo =
      answerSession.active && modal.open
        ? (modal.contains(navigationState.lastTrigger) && navigationState.lastTrigger) ||
          modal.querySelector('[data-tool="' + CSS.escape(page) + '"][data-value="' + CSS.escape(value) + '"]') ||
          modal.querySelector('[data-tool="' + CSS.escape(page) + '"]') || modal.querySelector('#sheetTitle')
      : questionFlow.sheet === 'call'
        ? (page === 'calendar' ? modal.querySelector('[data-tool="calendar"][data-value="' + CSS.escape(value) + '"]') : null) || modal.querySelector('.call-items')
        : inventoryTurn && navigationState.lastTrigger?.isConnected
          ? navigationState.lastTrigger
        : navigationState.lastTrigger?.isConnected &&
            navigationState.lastTrigger.matches('#app [data-tool]')
          ? navigationState.lastTrigger
          : document.querySelector('#app ' + (returnSelector() || 'main'));
    toolsDialog.returnSelector = returnSelector(toolsDialog.returnTo);
    toolsDialog.returnTop = toolsDialog.returnTo?.getBoundingClientRect().top;
    panelTransition.show(toolsDialog);
  }
  restoreToolPosition(page, position, restored?.toolView);
}

function restoreToolPanel(state, pendingItems) {
  const route = state.toolPath?.at(-1);
  if (
    route &&
    Object.hasOwn(estimateToolPanels, route.page) &&
    (route.page !== 'link' || issuedShare.lastLink)
  ) {
    return showTool(route, state, pendingItems);
  }
  // Older sessions stored only "tools: true". A one-time link also expires from memory on reload.
  let page = d.size ? 'quote' : 'library';
  if (questionFlow.sheet === 'call') page = 'inventory';
  if (route?.page === 'link') page = 'library';
  const fallback = {
    page,
    value: '',
    comparison: null,
  };
  const path = state.toolPath?.slice(0, -1) || [];
  const restored = {
    ...state,
    toolPath: [...path, fallback],
    toolView: null,
  };
  history.replaceState(restored, '');
  showTool(fallback, restored);
}

function closeTools() {
  estimateToolPanels[toolPage]?.leave?.();
  clearToolPosition();
  selectTool('', toolPanelsState.toolValue);
  toolsDialog.close();
  const target = toolsDialog.returnTo?.isConnected
    ? toolsDialog.returnTo
    : toolsDialog.returnSelector && document.querySelector('#app ' + toolsDialog.returnSelector);
  if (!resumeChatQuestion(pageHistory.pages[pageHistory.id]) && target) focusPoint(target);
  scheduleStepHint();
  releasePanel(toolsDialog);
  toolsDialog.replaceChildren();
  issuedShare.lastLink = null;
}

// Consume the dialog entry before a choice can navigate or replace the draft.
let afterToolBack = null;

function leaveTools(finish, commit) {
  if (afterToolBack || toolsDialog.dataset.transition === 'exit') return;
  // Commit synchronously once; validation can keep the panel open.
  if (commit?.() === false) return;
  if (!history.state?.tools) return panelTransition.leave(toolsDialog, finish);
  afterToolBack = finish;
  toolHistory.close();
}

function handleToolHistory(state) {
  if (afterToolBack) {
    const finish = afterToolBack;
    afterToolBack = null;
    finish();
    return true;
  }
  if (state?.tools && state.id === pageHistory.id) {
    restoreToolPanel(state);
    return true;
  }
  if (toolsDialog.open) {
    closeTools();
    if (state?.id === pageHistory.id) return true;
  }
  return false;
}

function initializeToolPanels() {
  mountToolHost();
  toolsDialog.oncancel = (e) => {
    if (e.target !== toolsDialog) return;
    e.preventDefault();
    if (fromComparison()) return openTools('compare', comparisonPath);
    leaveTools(closeTools);
  };
}

export { toolError, paintTools, openTools, restoreToolPanel, closeTools, leaveTools, handleToolHistory, initializeToolPanels };
