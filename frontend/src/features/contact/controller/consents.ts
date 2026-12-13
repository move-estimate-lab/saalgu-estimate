import { clearFeedback, fieldIssue } from '../../shell/controller/field-feedback';
import { focusPoint } from '../../../shared/browser/focus';
import { modal } from '../../shell/workspace/host-elements';
import { revealDialogField } from '../../shell/controller/dialog-field';
import { visibleBounds, reveal } from '../../shell/controller/reading-position';

import { requiredConsent } from '../services/required-consent';

function showMissingConsent(root, focus) {
  const group = root.querySelector('.individual');
  const master = root.querySelector('[data-required]');
  if (!group || (group.hidden && !master.indeterminate)) return false;
  const missing = group.querySelector('input:not(:checked)');
  if (!missing) return false;
  const toggle = root.querySelector('[data-act=terms]');
  group.hidden = false;
  toggle.textContent = '접기';
  toggle.setAttribute('aria-expanded', 'true');
  clearFeedback(master);
  const message =
    missing.dataset.consent === 'contact'
      ? '개인정보 수집·이용 동의를 확인해 주세요.'
      : '협력업체 제공 동의를 확인해 주세요.';
  fieldIssue('[data-consent="' + missing.dataset.consent + '"]', message, false);
  if (focus) {
    focusPoint(missing);
    const hint = document.getElementById(missing.dataset.issue);
    if (modal.open) {
      hint.scrollIntoView({
        block: 'nearest',
      });
      revealDialogField(missing);
    } else {
      const { top, bottom } = visibleBounds();
      const end = missing.getBoundingClientRect().bottom + 12;
      const bounds = hint.getBoundingClientRect();
      if (end - bounds.top <= bottom - top)
        reveal(hint, {
          following: end - bounds.bottom,
        });
      else reveal(missing.closest('label'));
    }
  }
  return true;
}

function syncRequired(root, data) {
  const master = root.querySelector('[data-required]');
  if (!master) return;
  const state = requiredConsent.state(data.consents);
  master.checked = state.checked;
  master.indeterminate = state.partial;
  for (const box of root.querySelectorAll('.individual input'))
    box.checked = data.consents?.[box.dataset.consent] === true;
  if (master.checked) clearFeedback(master);
  for (const box of root.querySelectorAll('.individual input[data-issue]'))
    if (box.checked || !master.indeterminate) clearFeedback(box);
}

export { showMissingConsent, syncRequired };
