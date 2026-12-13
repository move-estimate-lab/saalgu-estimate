import { fieldIssue, clearFeedback } from '../../features/shell/controller/field-feedback';
import { phoneOK } from '../../entities/contact/model/phone';

export function listenForFieldFeedback() {
  document.addEventListener(
    'input',
    (e) => {
      const el = e.target;
      if (
        el.matches('[data-person=phone],[data-correction]') &&
        !phoneOK({
          phone: el.value,
        })
      )
        return;
      if (el.closest('[data-floor-editor]')) return;
      if (el.matches('[data-person=name],#manual,#block') && !el.value.trim()) return;
      if (el.matches('[data-required],[data-consent]')) return;
      clearFeedback(el);
    },
    true,
  );
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') document.body.classList.add('keyboard');
  });
  document.addEventListener('pointerdown', () => document.body.classList.remove('keyboard'));
}
