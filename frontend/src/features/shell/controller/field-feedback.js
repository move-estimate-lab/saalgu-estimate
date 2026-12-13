import { modal } from '../workspace/host-elements';
import { revealDialogField } from './dialog-field';
import { reveal } from './reading-position';

function error(msg) {
  const root = modal.open ? modal : document.querySelector('#app');
  const hint = root.querySelector('.err');
  if (!hint) return;
  const action = root.querySelector('[data-act=request],[data-act=shareDial],[data-act=next]');
  // A footer may contain two actions in a grid. Never insert a message as
  // another action, or move it into a collapsed renewal form.
  if (action?.getClientRects().length && !action.closest('[data-panel-actions]'))
    action.before(hint);
  hint.textContent = msg;
  hint.scrollIntoView({
    block: 'nearest',
  });
}
let feedbackId = 0;
function clearFeedback(el) {
  if (!el?.dataset.issue) return;
  document.getElementById(el.dataset.issue)?.remove();
  const ids = (el.getAttribute('aria-describedby') || '')
    .split(' ')
    .filter((id) => id && id !== el.dataset.issue);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
  el.removeAttribute('aria-invalid');
  delete el.dataset.issue;
}
function fieldIssue(selector, message, focus = true) {
  const root = modal.open ? modal : document.querySelector('#app');
  const el = root.querySelector(selector);
  if (!el) return error(message);
  for (let parent = el.parentElement; parent; parent = parent.parentElement)
    if (parent.matches('details')) parent.open = true;
  clearFeedback(el);
  const hint = document.createElement('small');
  hint.className = 'field-issue';
  hint.id = 'issue-' + ++feedbackId;
  hint.setAttribute('role', 'alert');
  const anchor =
    el.closest('.consent-row')?.closest('.required')?.querySelector('.required-head') ||
    el.closest('.required-head,.share-check,.date-line,.consent-row label') ||
    el;
  const slot =
    el.id === 'floorValue'
      ? el.closest('#floor').querySelector('[data-feedback-slot]')
      : anchor.nextElementSibling;
  if (slot?.hasAttribute('data-feedback-slot')) slot.append(hint);
  else anchor.after(hint);
  el.dataset.issue = hint.id;
  el.setAttribute('aria-invalid', 'true');
  el.setAttribute(
    'aria-describedby',
    [el.getAttribute('aria-describedby'), hint.id].filter(Boolean).join(' '),
  );
  hint.textContent = message;
  if (focus) {
    el.focus({
      preventScroll: true,
    });
    if (modal.open) revealDialogField(el);
    else
      reveal(anchor, {
        following: 40,
      });
  }
}
export { error, clearFeedback, fieldIssue };
