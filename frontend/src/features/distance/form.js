import { distanceInput } from './services/distance-input';
import { toolsDialog } from '../shell/workspace/tool-host';
import { revealDialogField } from '../shell/controller/dialog-field';
export function showDistanceValidity(input) {
  const hint = input.form.querySelector('#kmIssue');
  if (input.validity.valid) {
    input.removeAttribute('aria-invalid');
    hint.textContent = '';
    return;
  }
  input.setAttribute('aria-invalid', 'true');
  hint.textContent = distanceInput.issue(input.validity);
}
export function initializeDistanceForm() {
  toolsDialog.addEventListener(
    'invalid',
    (e) => {
      if (!e.target.matches('#kmForm input')) return;
      e.preventDefault();
      showDistanceValidity(e.target);
      e.target.focus({
        preventScroll: true,
      });
      revealDialogField(e.target.form);
    },
    true,
  );
  toolsDialog.addEventListener('focusin', (e) => {
    if (e.target.matches('#kmForm input')) revealDialogField(e.target.form);
  });
}
