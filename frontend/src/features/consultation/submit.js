import { bookingMatches } from '../../entities/estimate/model/review-contact';
import { customerPhotos } from '../inventory/customer-photos';
import { quotePreviews } from '../../entities/quote/preview';
import { questionFlow } from '../navigation/model/question-flow';
import { stage } from '../navigation/model/stages';
import { firstIncompleteQuestion } from '../navigation/services/question-completion';
import { prepareIntake } from './adapter/intake';
import { d } from '../estimate/model/draft';
import { consultationDraft } from './model/active-draft';
import { modal } from '../shell/workspace/host-elements';
import { beginSubmission, showSubmissionFailure } from './controller/submit-feedback';

import { panelTransition } from '../../shared/panels/panel-transition';
import { submissionState } from './model/submission-state';
async function submit(
  call,
  { route, validateForm, sendRequest, reviewAction, onReceipt, visitIsCurrent, reportPreviousSubmission },
) {
  if (submissionState.posting) {
    const surface = modal.open ? modal : document.querySelector('#app');
    if (
      !surface.querySelector(
        '[data-act=request][aria-disabled=true],[data-act=next][aria-disabled=true]',
      )
    )
      reportPreviousSubmission('앞선 신청을 접수 중이에요. 결과를 확인한 뒤 다시 신청해 주세요.');
    return;
  }
  if (call && consultationDraft.session.conflicts.length) {
    modal.querySelector('[data-act=resolveCall]')?.focus();
    return;
  }
  const draft = call ? consultationDraft.data : d;
  const contact = !call && questionFlow.contacting;
  if (contact && contact.kind === 'booking' && !bookingMatches(contact, quotePreviews.read(draft)?.fixedAmount)) {
    reviewAction();
    return;
  }
  if (!validateForm(draft, call)) return;
  const attach = !!(call ? modal : document.querySelector('#app')).querySelector('[data-photo-consent]:checked');
  const { record: application, payload } = prepareIntake(draft, {
    call,
    bookingAmount: contact && contact.kind === 'booking' ? contact.amount : undefined,
    pictures: customerPhotos.attachments(),
    attach,
    time: new Date().toISOString(),
  });
  if (!call) {
    const incomplete = firstIncompleteQuestion(application);
    if (incomplete !== stage.review) return route(incomplete);
  }
  submissionState.posting = true;
  const action = (modal.open ? modal : document.querySelector('#app')).querySelector('[data-act=request],[data-act=next]');
  const finishSubmission = beginSubmission(action);
  // Native history can leave the form while the HTTP operation is in flight.
  // If it was replaced, a late response belongs to the submitted snapshot only.
  const stillOnForm = () => visitIsCurrent() && (!action || action.isConnected);
  try {
    let result;
    try {
      result = await sendRequest(payload);
    } catch (failure) {
      if (stillOnForm() && action) {
        const priceChanged = failure?.status === 409 && Boolean(application.bookingAmount);
        if (priceChanged) quotePreviews.retry('page');
        showSubmissionFailure(action, { priceChanged });
      }
      else reportPreviousSubmission('앞서 보낸 신청의 접수 결과를 확인하지 못했어요.');
      return;
    }
    application.quote = result.quote;
    if (result.phone) application.phone = result.phone;
    application.receipt = result.receipt;
    if (stillOnForm() && modal.open) {
      await new Promise((resolve) => panelTransition.leave(modal, resolve));
    }
    if (stillOnForm()) onReceipt(application);
    else reportPreviousSubmission('앞서 보낸 신청이 접수됐어요. 접수 번호 ' + result.receipt);
  } finally {
    submissionState.posting = false;
    finishSubmission();
    reviewAction();
  }
}
export { submit };
