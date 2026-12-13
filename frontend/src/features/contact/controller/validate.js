import { contactFieldSelectors } from './field-selectors';
import { modal } from '../../shell/workspace/host-elements';
import { contactIssues } from '../services/issues';
import { showMissingConsent } from './consents';
import { fieldIssue } from '../../shell/controller/field-feedback';

export function checkContact(data) {
  const issues = contactIssues(data);
  for (let i = issues.length - 1; i >= 0; i--) {
    if (issues[i].field === 'consent' && showMissingConsent(modal.open ? modal : document.querySelector('#app'), i === 0))
      continue;
    fieldIssue(contactFieldSelectors[issues[i].field], issues[i].message, i === 0);
  }
  return !issues.length;
}
