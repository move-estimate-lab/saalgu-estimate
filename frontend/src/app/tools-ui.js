import { actionErrorMessage } from '../shared/model/action-error';
import { forgetAccountContact } from './forms/contact-editor';
import { saveSession } from './save-session';
import { entryAccount } from './account-login';
import { currentProfile } from '../features/account/model/current-profile';
import { libraryToolActions } from './library/tool-actions';
import { planToolActions } from './plan/tool-actions';
import { calendarToolActions } from './calendar/tool-actions';
import { distanceToolActions } from './distance/tool-actions';
import { createNavigationToolActions } from './tool-navigation-actions';
import { specialPage, editorRequestId } from '../features/shell/workspace/route';
import { specialAction } from './workspace-entry';
import { fromComparison } from '../features/navigation/model/tool-session';
import { comparisonPath, toolPage, toolPanelsState } from '../features/navigation/model/tool-session';
import { closeTools, leaveTools, openTools, toolError } from './tool-panels';
import { toolsDialog } from '../features/shell/workspace/tool-host';
import { estimateToolPanels } from './estimate-tool-panels';
import { navigationState } from '../features/navigation/model/interaction';
import { planActionError, runShareAction, shareProgress } from '../features/library/feedback';
export function initializeTools({ inventory, address, openSheet, refreshContact }) {
  async function toolAction(action, value, button) {
    if (specialPage && !editorRequestId) return specialAction(action, value);
    if (action === 'close' && fromComparison()) return openTools('compare', comparisonPath);
    if (
      ['plus', 'minus', 'deleteItem', 'confirmItems'].includes(action) &&
      !inventory.validCounts(action === 'confirmItems' ? null : value)
    )
      return;
    if (action === 'close' && history.state?.tools) return leaveTools(closeTools);
    if (Object.hasOwn(toolActions, action))
      return toolActions[action]({
        action,
        value,
        button,
      });
    if (Object.hasOwn(estimateToolPanels, action)) return openTools(action, value);
  }
  const toolActions = {
    async accountLogout({ button }) {
      if (button.disabled || !currentProfile.read()) return;
      button.disabled = true;
      try {
        await entryAccount.logout();
        forgetAccountContact();
        currentProfile.set(null);
        saveSession();
        refreshContact();
        if (toolPage === 'more' && toolsDialog.open) leaveTools(closeTools);
      } catch {
        const message = '로그아웃하지 못했어요. 다시 시도해 주세요.';
        if (toolsDialog.open) toolError(message);
        else document.querySelector('#app .err').textContent = message;
      } finally {
        button.disabled = false;
      }
    },
    ...inventory.actions,
    ...libraryToolActions,
    ...planToolActions,
    ...calendarToolActions,
    ...distanceToolActions,
    ...createNavigationToolActions({
      changePendingArea: address.changePendingArea,
      openSheet,
    }),
  };
  document.addEventListener(
    'click',
    (e) => {
      const button = e.target.closest('[data-tool]');
      if (!button) return;
      if (toolPage === 'quote' && toolsDialog.contains(button))
        toolPanelsState.costTrigger = button.dataset.tool;
      if (button.closest('#app, dialog[data-estimate-sheet]')) navigationState.lastTrigger = button;
      e.preventDefault();
      e.stopImmediatePropagation();
      const action = Object.hasOwn(shareProgress, button.dataset.tool)
        ? runShareAction(button, toolAction)
        : toolAction(button.dataset.tool, button.dataset.value, button);
      action.catch((err) => {
        const message = actionErrorMessage(err, '처리하지 못했어요. 다시 시도해 주세요.');
        if (specialPage) document.querySelector('.err').textContent = message;
        else if (
          ['savePlan', 'restore', 'acceptRestore', 'publishLink', 'revokeLink', 'forget'].includes(
            button.dataset.tool,
          )
        )
          planActionError(button, message);
        else toolError(message);
      });
    },
    true,
  );
}
