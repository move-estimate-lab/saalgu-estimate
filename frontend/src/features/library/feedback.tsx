import { highlightUpdate } from '../../shared/ui/highlight-update';
import { toolsDialog } from '../shell/workspace/tool-host';
import { panelLayout } from '../shell/panel-layout';
import { focusPoint } from '../../shared/browser/focus';
import { savedOverview } from './read-library';
import { renderContent, replaceContent } from '../../shared/ui/root';
import { librarySaveAction, librarySavedRows } from './ui/library';
import { d } from '../estimate/model/draft';
function revealToolFeedback(first, last, preview = Infinity) {
  const top = toolsDialog.querySelector<HTMLElement>('.tool-head').getBoundingClientRect().bottom + 10;
  const bottom = toolsDialog.getBoundingClientRect().bottom - 10;
  const start = first.getBoundingClientRect().top;
  const end = Math.min(last.getBoundingClientRect().bottom, last.getBoundingClientRect().top + preview);
  panelLayout.scrollArea(toolsDialog).scrollTop += Math.min(start - top, Math.max(0, end - bottom));
}
function planActionError(button, message) {
  if (!button.isConnected || !toolsDialog.open) return;
  const error = toolsDialog.querySelector<HTMLElement>('.tool-body > .err, .plan-action-error');
  const group = button.closest('.cost-actions, .plan-actions, .active-link') || button;
  const buttonTop = button.getBoundingClientRect().top;
  const before = ['publishLink', 'revokeLink'].includes(button.dataset.tool);
  if (before) group.before(error);
  else group.after(error);
  error.classList.add('plan-action-error');
  error.textContent = message;
  focusPoint(button);
  panelLayout.scrollArea(toolsDialog).scrollTop += button.getBoundingClientRect().top - buttonTop;
  revealToolFeedback(before ? error : button, before ? button : error);
}
function clearPlanActionError() {
  const error = toolsDialog.querySelector<HTMLElement>('.plan-action-error');
  if (!error) return;
  error.textContent = '';
  error.classList.remove('plan-action-error');
  toolsDialog.querySelector<HTMLElement>('.tool-body').prepend(error);
}
function refreshSavedPlans(button) {
  const top = button.getBoundingClientRect().top;
  const saving = button.dataset.tool === 'savePlan';
  const { cards, current, saved } = savedOverview(d);
  const list = toolsDialog.querySelector<HTMLElement>('.saved-plans');
  const entry = button.closest('.saved-item');
  const neighbor = entry?.nextElementSibling || entry?.previousElementSibling;
  clearPlanActionError();
  const save = toolsDialog.querySelector<HTMLElement>('.library-save');
  if (save) replaceContent(save, librarySaveAction(current, saved));
  renderContent(list, librarySavedRows(cards, Boolean(d.size)));
  if (saving) highlightUpdate(list.querySelector('.saved-item'), 'row');
  const target = saving
    ? toolsDialog.querySelector<HTMLElement>('.saved-status')
    : neighbor?.isConnected
      ? neighbor
      : list.querySelector<HTMLElement>('.saved-item, p');
  focusPoint(target);
  panelLayout.scrollArea(toolsDialog).scrollTop += target.getBoundingClientRect().top - top;
  revealToolFeedback(target, target, 48);
}
const shareProgress = {
  publishLink: '링크 만드는 중…',
  revokeLink: '폐기 중…',
  copy: '주소 복사 중…',
};
async function runShareAction(button, execute) {
  focusPoint(button);
  if (button.getAttribute('aria-busy') === 'true') return;
  const { tool, value } = button.dataset;
  const label = button.querySelector('span') || button;
  const original = label.textContent;
  button.setAttribute('aria-busy', 'true');
  button.setAttribute('aria-disabled', 'true');
  label.textContent = shareProgress[tool];
  try {
    await execute(tool, value, button);
  } finally {
    if (label.textContent === shareProgress[tool]) label.textContent = original;
    button.removeAttribute('aria-busy');
    button.removeAttribute('aria-disabled');
  }
}
export {
  revealToolFeedback,
  planActionError,
  clearPlanActionError,
  refreshSavedPlans,
  shareProgress,
  runShareAction,
};
