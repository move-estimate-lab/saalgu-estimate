import { focusPoint } from '../../../shared/browser/focus';
import { panelLayout } from '../../shell/panel-layout';

function beginSubmission(action) {
  if (!action) return () => {};
  const root = action.closest('dialog') || document.querySelector('#app');
  const label = action.textContent;
  const paused = [];
  // Keep the submitted answers unchanged while the server saves this snapshot.
  for (let node = action; node !== root; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling === node || sibling.inert) continue;
      sibling.inert = true;
      paused.push(sibling);
    }
  }
  const hint = root.querySelector('.err');
  if (hint) hint.textContent = '';
  action.setAttribute('aria-live', 'polite');
  action.setAttribute('aria-disabled', 'true');
  action.textContent = '접수 중…';
  return () => {
    paused.forEach((node) => {
      node.inert = false;
    });
    action.removeAttribute('aria-disabled');
    action.removeAttribute('aria-live');
    action.textContent = label;
  };
}

function showSubmissionFailure(action, { priceChanged }) {
  const dialog = action.closest('dialog');
  const dock = action.closest('.quote-dock');
  const hint = (dialog || document.querySelector('#app')).querySelector('.err');
  hint.classList.add('submission-error');
  if (dialog) action.before(hint);
  else dock.prepend(hint);
  hint.textContent = priceChanged
    ? '예약 금액이 바뀌었어요. 견적을 다시 확인해 주세요.'
    : '접수 결과를 확인하지 못했어요. 다시 시도해 주세요.';
  focusPoint(action);
  if (dialog) {
    const body = panelLayout.scrollArea(dialog);
    body.scrollTop = body.scrollHeight;
  } else {
    // The dock can switch between sticky and inline as the viewport shrinks.
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'instant',
    });
  }
}

export { beginSubmission, showSubmissionFailure };
