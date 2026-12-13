import { scheduleSheet } from '../features/plan/ui/schedule-layout';
import { sheetDialogClass } from '../shared/ui/panel-style';
import { firstIncompleteQuestion } from '../features/navigation/services/question-completion';
import { finishVanPlan } from './plan/van-flow';
import { stage } from '../features/navigation/model/stages';
import { vanFlowState } from '../features/navigation/model/van-position';
import { releasePanel } from '../shared/ui/root';
import { draw } from './render';
import { applyEntryContact } from '../features/contact/services/entry-contact';
import { currentProfile } from '../features/account/model/current-profile';
import { stopForStage } from '../features/navigation/model/stages';
import { modal } from '../features/shell/workspace/host-elements';
import { d, estimateDraft } from '../features/estimate/model/draft';
import { answerSheet } from '../features/conversation/model/answer-sheet';
import { answerSession } from './answer-session';
import { answerPanel } from './answer-panel';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { resumeCallback } from '../features/consultation/consultation-draft';
import { accordion } from '../shared/disclosure/accordion';
import { recordBreakdown } from '../entities/inventory/model/loose-items';
import { back, push, route, revisitNewInventoryQuestions, syncScheduleVisit } from './page-history';
import { save } from './persist-estimate';
import { panelTransition } from '../shared/panels/panel-transition';
import { estimateSheets } from './estimate-sheets';
import { panelLayout } from '../features/shell/panel-layout';
import { captureReturnGroup, returnSelector } from '../features/navigation/controller/focus';
import { focusPoint } from '../shared/browser/focus';
import { refreshPreview } from '../features/consultation/refresh';
import { syncRequired } from '../features/contact/controller/consents';
import { submissionState } from '../features/consultation/model/submission-state';
export const pageSheetsState = {
  parentSheetView: null,
};
function resumeCall() {
  consultationDraft.session = resumeCallback(d, consultationDraft.session);
}
export function showCallbackEstimate() {
  if (questionFlow.sheet !== 'call' || modal.dataset.transition === 'exit') return;
  pageSheetsState.parentSheetView = {
    id: pageHistory.id, returnAction: 'callReview', view: accordion.capture(modal),
  };
  panelTransition.leave(modal, () => {
    push();
    modal.close();
    releasePanel(modal);
    modal.replaceChildren();
    questionFlow.sheet = '';
    questionFlow.step = stage.review;
    questionFlow.contacting = false;
    questionFlow.trip = false;
    vanFlowState.step = '';
    save();
    draw();
    focusPoint(document.querySelector('.review-sheet h1,.review-sheet h2'));
  });
}
function openSheet(k) {
  pageSheetsState.parentSheetView = modal.open
    ? {
        id: pageHistory.id,
        returnAction: k === 'accountContact' ? 'accountContact' : 'dial',
        view: accordion.capture(modal),
      }
    : null;
  push();
  // The overlay is another history entry, never another step in the journey.
  // Keep the underlying chat visit intact if this tab is reloaded inside a sheet.
  if (answerSheet(k)) {
    const parent = pageHistory.pages[pageHistory.parentPageId];
    pageHistory.pages[pageHistory.id] = { ...parent, beginsEstimate: false, chatReturn: false };
  }
  questionFlow.sheet = k;
  if (k === 'call') resumeCall();
  save();
  renderSheet(k);
}
function renderSheet(k) {
  panelTransition.change(modal, k, {
    force: k === 'dial',
  });
  modal.dataset.sheet = k;
  const sheetLayout = {
    search: 'sg:[--panel-limit:100dvh]',
    editService: 'sg:[--panel-limit:100dvh]',
    call: [
      'callback sg:[--panel-limit:100dvh] sg:h-[min(640px,92dvh,var(--panel-room))]',
      'sg:[@media(max-height:540px)]:h-(--panel-room)! sg:[@media(max-height:540px)]:[--head-space:4px]!',
      'sg:[@media(max-height:450px)]:[--panel-edge:4px] sg:[@media(max-height:450px)]:[&>.panel-head]:py-0!',
      'sg:[@media(max-height:450px)]:pb-[max(4px,env(safe-area-inset-bottom))]! sg:[@media(max-height:450px)]:[&>.panel-footer]:pt-1!',
      'sg:[@media(max-height:450px)]:[&>.panel-footer_button]:min-h-touch! sg:[@media(max-height:450px)]:[&>.panel-footer_button]:py-1!',
    ].join(' '),
    dial: 'sg:[--panel-limit:100dvh] sg:has-[.dial-summary]:h-[min(408px,var(--panel-room))]',
  };
  const subject = answerSheet(k, d);
  const draft = subject && answerSession.open(subject, d);
  if (!draft) answerSession.close();
  modal.dataset.frame = k === 'looseBreakdown' ? 'anchored' : 'fit';
  const layout = subject?.kind === 'schedule' ? scheduleSheet : sheetLayout[k];
  modal.className = sheetDialogClass + ' ' + (layout || '');
  if (k === 'call') applyEntryContact(consultationDraft.data, currentProfile.read());
  const sheet = estimateSheets[k];
  const visitId = pageHistory.id;
  const groupPosition = draft && captureReturnGroup(pageHistory.pages[pageHistory.parentPageId]?.trigger);
  let applied = false;
  function applyAnswer(estimate) {
    if (applied || !draft || answerSession.active !== draft ||
        history.state?.id !== visitId || !modal.open || modal.dataset.transition === 'exit') return;
    applied = true;
    const parent = pageHistory.pages[pageHistory.parentPageId];
    if (parent && groupPosition) parent.groupPosition = groupPosition;
    if (subject.kind === 'scope') revisitNewInventoryQuestions(parent, d, estimate);
    if (subject.kind === 'cargoNote' && !estimate.cargo && parent) {
      // The empty memo no longer has a row to focus after saving.
      parent.trigger = returnSelector(document.querySelector('.review-answers [data-tool=inventory]'));
    }
    estimateDraft.replace(estimate);
    syncScheduleVisit(parent, estimate);
    save({beforeReturn: true});
    back();
  }
  const manualText = pageHistory.pages[pageHistory.parentPageId]?.manualText;
  const {
    title,
    body: html,
    headerAction,
    footer,
  } = draft ? answerPanel({
    draft,
    fromReview: questionFlow.step === stage.review,
    onApply: applyAnswer,
  }) : sheet.render({
    data: d,
    index: stopForStage(questionFlow.step),
    manualText,
    onApply() {
      if (k === 'vanScope' && questionFlow.step === stage.review && firstIncompleteQuestion(d) !== stage.review)
        questionFlow.afterClose = finishVanPlan;
      save({beforeReturn: true});
      back();
    },
    onBreakdown(detail) {
      if (applied || k !== 'looseBreakdown' || history.state?.id !== visitId ||
          !modal.open || modal.dataset.transition === 'exit') return;
      applied = true;
      const parent = pageHistory.pages[pageHistory.parentPageId];
      recordBreakdown(d, detail);
      if (questionFlow.step === stage.packingInventory &&
          ['looseItemStatus', 'boxCount'].includes(parent?.chatTurn)) {
        questionFlow.afterClose = () => route(stage.review);
      }
      save({ beforeReturn: true });
      back();
    },
    onSignedIn(contact) {
      if (
        questionFlow.sheet !== 'accountContact' ||
        history.state?.id !== visitId ||
        !modal.open ||
        modal.dataset.transition === 'exit'
      )
        return;
      const fromCall = pageHistory.pages[pageHistory.parentPageId]?.overlay === 'call';
      currentProfile.set(contact);
      questionFlow.afterClose = () => {
        const root = fromCall ? modal : document.querySelector('#app');
        focusPoint(root.querySelector('[data-person]') || root.querySelector('.sizes button'));
      };
      save();
      back();
    },
  });
  modal.setAttribute('aria-labelledby', 'sheetTitle');
  panelLayout.mountFrame(modal, {
    kind: 'sheet',
    title: subject?.title ?? title ?? sheet.title,
    headerAction,
    content: html,
    footer,
  });
  if (k === 'search') modal.querySelector('iframe').dataset.started = performance.now();
  panelTransition.show(modal);
  panelLayout.scrollArea(modal).scrollTop = 0;
  const dateField = subject?.kind === 'schedule' && subject.focus !== 'timing'
    ? subject.focus === 'pickup' && (draft.dates.storage || d.date) ? 'pickupDate' : 'moveDate'
    : '';
  focusPoint(
    (subject?.kind === 'schedule' && subject.focus === 'timing' && modal.querySelector('[aria-pressed=true]')) ||
    (dateField && modal.querySelector('[data-tool=calendar][data-value="' + dateField + '"]')) ||
    modal.querySelector('#block') ||
      ((k === 'manualAddress' || (k === 'search' && manualText !== undefined)) &&
        modal.querySelector('#manual')) ||
      modal.querySelector('h2'),
  );
  if (draft) return;
  refreshPreview();
  if (!modal.querySelector('.call-conflict')) syncRequired(modal, consultationDraft.data);
}
export { resumeCall, openSheet, renderSheet };
export function initializePageSheets() {
  modal.oncancel = (e) => {
    if (e.target !== modal) return;
    e.preventDefault();
    if (!submissionState.posting) back();
  };
}
