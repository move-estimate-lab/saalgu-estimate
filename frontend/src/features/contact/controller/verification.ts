import { contactFieldSelectors } from './field-selectors';
import {
  changeContactValue,
  verificationIssue,
  contactAuthNotice,
} from '../../../entities/contact/model/verification';
import { modal } from '../../shell/workspace/host-elements';
import { replaceContent } from '../../../shared/ui/root';
import { verification } from '../ui/consent';
import { requiredConsent } from '../services/required-consent';
import { syncRequired } from './consents';
import { phoneOK, phoneHint, phoneLabel } from '../../../entities/contact/model/phone';
import { fieldIssue } from '../../shell/controller/field-feedback';
import { accordion } from '../../../shared/disclosure/accordion';
import { focusPoint } from '../../../shared/browser/focus';

function authEvent(event, { data, root }, onChange) {
  const target = event.target;
  if (target.dataset.person) {
    const reset = changeContactValue(data, target.dataset.person, target.value);
    if (reset) {
      root.querySelector('.auth-reset').textContent = contactAuthNotice(data);
      const panel = root.querySelector('.verify');
      if (panel) replaceContent(panel, verification(data));
    }
  } else if (target.hasAttribute('data-required')) {
    data.consents = requiredConsent.select(data.consents, target.checked);
  } else if (target.dataset.consent) {
    data.consents = { ...data.consents, [target.dataset.consent]: target.checked };
  } else return false;
  syncRequired(root, data);
  root.querySelectorAll('.err').forEach((el) => (el.textContent = ''));
  onChange();
  return true;
}

function authClick(button, { data, root }, onChange) {
  const panel = button.closest('.verify');
  if (button.dataset.method) {
    data.verification = button.dataset.method;
    data.demoVerified = false;
  } else if (button.dataset.act === 'verify') {
    const problem = verificationIssue(data, panel.querySelector('[data-code]')?.value);
    if (problem) {
      fieldIssue(contactFieldSelectors[problem.field], problem.message);
      return true;
    }
    data.demoVerified = true;
  } else return false;
  delete data.authReset;
  root.querySelector('.auth-reset').textContent = contactAuthNotice(data);
  const summary = panel.querySelector('summary');
  const update = () => replaceContent(panel, verification(data));
  if (data.demoVerified || data.verification === 'none') {
    accordion.set(summary, panel, false);
    update();
    focusPoint(panel.querySelector('summary'));
  } else {
    accordion.resize(panel, update);
    focusPoint(panel.querySelector('[data-code],[data-act=verify]'));
  }
  root.querySelectorAll('.err').forEach((el) => (el.textContent = ''));
  onChange();
  return true;
}

function listenForContactChanges() {
  document.addEventListener('focusout', ({ target }) => {
    if (!(target instanceof HTMLInputElement)) return;
    if (!target.matches('[data-person=phone]') || !target.isConnected) return;
    if (
      phoneOK({
        phone: target.value,
      })
    )
      target.value = phoneLabel(target.value);
    else if (
      target.value.trim() &&
      !target.dataset.issue &&
      (modal.open ? modal : document.querySelector('#app')).contains(target)
    )
      fieldIssue('[data-person=phone]', phoneHint, false);
  });
}

export { authEvent, authClick, listenForContactChanges };
