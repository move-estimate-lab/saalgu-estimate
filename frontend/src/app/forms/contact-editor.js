import { clearAccountDefaults } from '../../entities/contact/model/contact-defaults';
import { committed, d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { pageHistory } from '../../features/navigation/model/history-state';
import { consultationDraft } from '../../features/consultation/model/active-draft';
import { modal } from '../../features/shell/workspace/host-elements';

export function contactEditor() {
  return questionFlow.sheet === 'call'
    ? { data: consultationDraft.data, root: modal }
    : { data: d, root: document.querySelector('#app') };
}

export function handoffSource() {
  const parent = pageHistory.pages[pageHistory.parentPageId];
  return parent?.overlay === 'call' && consultationDraft.session ? consultationDraft.data : d;
}

// Apply logout to the active estimate, its independent callback and any open
// edit copies that browser Back can still restore. Manual input stays intact.
export function forgetAccountContact() {
  clearAccountDefaults(committed);
  clearAccountDefaults(d);
  clearAccountDefaults(consultationDraft.data);
  clearAccountDefaults(consultationDraft.session?.base);
  for (const visit of Object.values(pageHistory.pages)) {
    clearAccountDefaults(visit?.edit?.data);
    clearAccountDefaults(visit?.callbackRequests);
  }
}
