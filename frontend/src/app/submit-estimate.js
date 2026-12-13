import { createIdentifier } from '../shared/browser/identifier';
import { requestSignature, sameRequest } from '../features/consultation/services/request-identity';
import { submitConsultation } from '../features/consultation/query/submit';
import { receiptAccess } from '../features/receipt/model/access';
import { vanFlowState } from '../features/navigation/model/van-position';
import { stage } from '../features/navigation/model/stages';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { estimateDraft } from '../features/estimate/model/draft';
import { draft } from '../features/draft/session-storage';
import { recentStorage } from '../features/draft/recent-storage';
import { modal } from '../features/shell/workspace/host-elements';
import { submit } from '../features/consultation/submit';
import { validateConsultationForm } from './forms/consultation';
import { clearPhotos } from '../features/inventory/model/photos';
import { reviewAction } from './navigation/dock';
import { route } from './page-history';
import { saveSession } from './save-session';
import { draw } from './render';

function reportPreviousSubmission(message) {
  const host = document.querySelector('dialog[open] .panel-body') || document.querySelector('#app main');
  if (!host) return;
  let notice = host.querySelector('[data-prior-submission]');
  if (!notice) {
    notice = document.createElement('p');
    notice.className = 'status';
    notice.dataset.priorSubmission = '';
    notice.setAttribute('role', 'status');
    host.append(notice);
  }
  notice.textContent = message;
}

export function submitEstimate(call) {
  const { run, id } = pageHistory;
  const recentAtStart = recentStorage.owned(run);
  const visitIsCurrent = () =>
    run === pageHistory.run && id === pageHistory.id && id === history.state?.id;

  async function sendRequest(payload) {
    const signature = await requestSignature(payload);
    const previous = receiptAccess.owner;
    const owner = sameRequest(previous, run, signature)
      ? { ...previous, run, signature }
      : { id: createIdentifier(), editKey: createIdentifier(), run, signature };
    // Start the original request even if its tab moved while hashing a photo.
    // Only its own journey may persist the retry credential.
    if (run === pageHistory.run) {
      receiptAccess.owner = owner;
      saveSession();
    }
    const result = await submitConsultation({ id: owner.id, editKey: owner.editKey, record: payload });
    if (!result.phone && receiptAccess.owner === owner) receiptAccess.owner = null;
    return result;
  }

  return submit(call, {
    route,
    validateForm: validateConsultationForm,
    sendRequest,
    reviewAction,
    visitIsCurrent,
    reportPreviousSubmission,
    onReceipt(application) {
      recentStorage.clear(recentAtStart);
      clearPhotos();
      consultationDraft.session = null;

      sessionStorage.removeItem(draft);
      modal.close();
      questionFlow.sheet = '';
      questionFlow.edit = null;
      vanFlowState.step = vanFlowState.resumeAfterChange = '';
      vanFlowState.scopeChosenEarly = false;
      questionFlow.step = stage.receipt;
      estimateDraft.activate(application);
      pageHistory.pages = {};
      pageHistory.parentPageId = null;

      draw();
      document.querySelector('.receipt-status h1')?.focus({ preventScroll: true });
    },
  });
}
