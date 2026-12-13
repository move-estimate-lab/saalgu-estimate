import { ActionError } from '../../shared/model/action-error';
import { issuedShare } from '../../features/library/model/issued-link';
import { issueManagedLink, revokeManagedLink } from '../../features/library/managed-links';
import { hasPrivateDraft, recentDraft } from '../../features/draft/drafts';
import { applyRestoredPlan, restorePlan } from '../draft/restore';
import { portable } from '../../features/draft/adapter/portable';
import { savePlan, savedPlans, forgetPlan } from '../../features/draft/plan-library';
import { recentStorage } from '../../features/draft/recent-storage';
import { familySummary } from '../../features/library/share-summary';
import { d } from '../../features/estimate/model/draft';
import { draftResume } from '../../features/draft/resume-state';
import { focusPoint } from '../../shared/browser/focus';
import { panelLayout } from '../../features/shell/panel-layout';
import { closeTools, leaveTools, openTools } from '../tool-panels';
import { toolPage } from '../../features/navigation/model/tool-session';
import { toolsDialog } from '../../features/shell/workspace/tool-host';
import {
  clearPlanActionError,
  refreshSavedPlans,
  revealToolFeedback,
} from '../../features/library/feedback';
import { draw } from '../render';

function restoreSavedEstimate(value) {
  const entry = savedPlans().find((v) => v.id === value);
  if (!entry) throw new ActionError('저장한 견적을 찾지 못했어요. 목록을 다시 확인해 주세요.');
  return restorePlan(entry);
}
async function copyLink({ button }) {
  const field = document.querySelector('#shareUrl');
  const help = document.querySelector('#copyHelp');
  try {
    await navigator.clipboard.writeText(field.value);
    if (!button.isConnected) return;
    const buttonTop = button.getBoundingClientRect().top;
    help.textContent = '';
    focusPoint(button);
    panelLayout.scrollArea(toolsDialog).scrollTop += button.getBoundingClientRect().top - buttonTop;
    revealToolFeedback(button, button);
  } catch {
    if (!field.isConnected) return;
    const buttonTop = button.getBoundingClientRect().top;
    help.textContent =
      '선택된 주소를 직접 복사해 주세요.';
    field.hidden = false;
    field.focus({
      preventScroll: true,
    });
    field.setSelectionRange(0, field.value.length, 'backward');
    requestAnimationFrame(() => {
      if (!field.isConnected) return;
      field.scrollTop = field.scrollLeft = 0;
      panelLayout.scrollArea(toolsDialog).scrollTop += button.getBoundingClientRect().top - buttonTop;
      revealToolFeedback(help, button);
    });
  }
  return;
}
const libraryToolActions = {
  savedLibrary() {
    openTools('library');
    const item = toolsDialog.querySelector('.saved-item');
    if (item) {
      item.scrollIntoView({
        block: 'center',
      });
      focusPoint(item);
    }
    return;
  },
  acceptRestore({ value }) {
    return restoreSavedEstimate(value);
  },
  recentChecks() {
    const recent = recentDraft();
    if (recent) applyRestoredPlan(recent.data, recent.position, { showChecks: true });
    else draw();
  },
  recent() {
    const recent = recentDraft();
    if (recent) return applyRestoredPlan(recent.data, recent.position);
    draftResume.choosingDraft = false;
    draw();
    return;
  },
  clearRecent() {
    const selected = recentStorage.read();
    return leaveTools(() => {
      closeTools();
      draw();
    }, () => recentStorage.clear(selected));
  },
  savePlan({ button }) {
    savePlan(d);
    if (toolPage === 'library') return refreshSavedPlans(button);
    return openTools('library');
  },
  forget({ value, button }) {
    forgetPlan(value);
    return refreshSavedPlans(button);
  },
  restore({ value }) {
    if (hasPrivateDraft()) return openTools('confirmRestore', value);
    return restoreSavedEstimate(value);
  },
  async publishLink({ value, button }) {
    const payload = value === 'family' ? familySummary(d) : portable(d);
    const result = await issueManagedLink(value, payload, () => button.isConnected);
    if (!result) return;
    issuedShare.lastLink = result;
    return openTools('link');
  },
  copy: copyLink,
  async revokeLink({ value, button }) {
    await revokeManagedLink(value);
    if (!button.isConnected) return;
    const top = button.getBoundingClientRect().top;
    clearPlanActionError();
    const row = button.closest('.active-link');
    row.querySelector('p')?.remove();
    const status = document.createElement('span');
    status.className = 'revoked-status';
    status.setAttribute('role', 'status');
    status.textContent = '폐기됨';
    button.replaceWith(status);
    focusPoint(status);
    panelLayout.scrollArea(toolsDialog).scrollTop += status.getBoundingClientRect().top - top;
    revealToolFeedback(row, row);
  },
};
export { libraryToolActions };
