import { stopPrompts } from '../entities/address/model/stop-prompts';
import { recentStorage } from '../features/draft/recent-storage';
import { saveSession } from './save-session';
import { answerSession } from './answer-session';
import { resumeChatQuestion } from '../features/conversation/return-to-question';
import { staffSession } from './staff-session';
import { showingTrip } from '../features/navigation/current-trip';
import { restoreVisit } from './restore-visit';
import { returnContext, returnFocus } from '../features/navigation/services/restore-target';
import { committed, d, estimateDraft } from '../features/estimate/model/draft';
import { resumeEstimate } from '../features/navigation/model/estimate-history';
import { retireRecentDraft } from '../features/draft/drafts';
import { draftResume } from '../features/draft/resume-state';
import { rememberPhotos, restorePhotos } from '../features/inventory/model/photos';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { fullyInView, reveal } from '../features/shell/controller/reading-position';
import { restoreSections } from '../features/navigation/reading-sections';
import { rememberProgress } from './draft/progress';
import { save } from './persist-estimate';
import { restoreTransportChoice, restoreTrigger } from '../features/navigation/controller/focus';
import { focusPoint } from '../shared/browser/focus';
import { followQuestion } from '../features/navigation/controller/follow-question';
import { modal } from '../features/shell/workspace/host-elements';
import { releasePanel } from '../shared/ui/root';
import { pageSheetsState, resumeCall } from './page-sheets';
import { restoreChecklist } from '../features/review/controller/checklist-position';
import { draw } from './render';
import { accordion } from '../shared/disclosure/accordion';
import { handleToolHistory } from './tool-panels';
import { toolsDialog } from '../features/shell/workspace/tool-host';
import { panelTransition } from '../shared/panels/panel-transition';
import { selectControl } from './forms/choice-dialog';
import { specialPage } from '../features/shell/workspace/route';
export function restore(key, { showAddressResults, dismissAddressResults, renderSheet }) {
  const page = pageHistory.pages[key];
  if (!page) return;
  const context = returnContext(key, page, {
    parentPageId: pageHistory.parentPageId,
    lookup: pageHistory.pages[pageHistory.id]?.lookup,
    sheet: questionFlow.sheet,
    edit: questionFlow.edit,
    step: questionFlow.step,
  });
  if (!page.overlay) {
    answerSession.close();
    modal.close();
    releasePanel(modal);
    modal.replaceChildren();
  }
  const restored = resumeEstimate({ pages: pageHistory.pages, from: pageHistory.id, to: key, current: committed });
  if (restored) {
    if (!restored.size) retireRecentDraft(committed);
    rememberPhotos(committed);
    restorePhotos(restored);
    estimateDraft.replace(restored);
    consultationDraft.session = null;
    draftResume.position = null;
  }
  restoreVisit(key, page);
  if (restored) save({ beforeReturn: true });
  else if (
    !specialPage && !page.choosingDraft && !page.paused && !page.edit &&
    !page.overlay && page.lookup === undefined && recentStorage.owned(pageHistory.run)
  ) {
    // WebKit can discard a tab without running pagehide. Remember the restored
    // question now, without taking a snapshot of the outgoing screen.
    rememberProgress();
    saveSession();
  }
  if (questionFlow.sheet === 'call') {
    if (!consultationDraft.session && page.callbackRequests)
      consultationDraft.session = {
        base: d,
        data: page.callbackRequests,
      };
    resumeCall();
  }
  // A cancelled lookup changes only its own history entry. Keep the actual
  // input, wrapping and caret of the question underneath the dialog.
  const keptQuestion = context.returningFromSearch && !restored && dismissAddressResults();
  // Committing a lookup can advance the conversation in this same history entry.
  if (!keptQuestion) draw(false, { restoring: !questionFlow.afterClose });
  restoreSections(page.opened);
  window.scrollTo({
    top: page.scroll || 0,
    behavior: 'instant',
  });
  const focus = returnFocus({
    ...context,
    sheet: questionFlow.sheet,
    lookup: page.lookup,
    hasAddressTrigger: !!document.querySelector('.address-search-trigger'),
  });
  if (focus === 'sheet') {
    renderSheet(questionFlow.sheet);
    if (pageSheetsState.parentSheetView?.id === key) {
      accordion.resume(modal, pageSheetsState.parentSheetView.view);
      focusPoint(modal.querySelector('[data-act=' + (pageSheetsState.parentSheetView.returnAction || 'dial') + ']'));
      pageSheetsState.parentSheetView = null;
    }
  } else if (focus === 'lookup') showAddressResults(page.lookup);
  else if (restoreChecklist(page.checklist) || resumeChatQuestion(page)) return;
  else if (focus === 'address-trigger') {
    const trigger = document.querySelector('.address-entry .address-search-trigger');
    focusPoint(trigger);
    if (trigger && !fullyInView(trigger)) reveal(trigger);
  } else {
    if (focus !== 'transport-or-trigger' || !restoreTransportChoice()) {
      restoreTrigger(page.trigger, page.groupPosition);
      delete page.groupPosition;
    }
    if (showingTrip() && page.trigger?.includes('continueTrip')) followQuestion(document.querySelector('.trip-date'));
  }
}
function visitHistory(state, restorePage) {
  if (handleToolHistory(state)) return;
  // The postal dialog occupies a child entry with the sheet's own visit id.
  // Its pop handler closes just that dialog, leaving the edit and scroll intact.
  if (answerSession.active && modal.open && state?.run === pageHistory.run && state.id === pageHistory.id) return;
  // The staff dialog owns its history entry. Restoring a customer journey here
  // would remount the form before the dialog receives its close event.
  if (staffSession.current?.panel) return;
  if (state?.run !== pageHistory.run || !pageHistory.pages[state.id]) return;
  const apply = () => {
    restorePage(state.id);
    const fn = questionFlow.afterClose;
    questionFlow.afterClose = null;
    fn?.();
    const phase = pageHistory.pages[pageHistory.id]?.placePhase;
    if (!questionFlow.edit && !questionFlow.sheet && (phase === 'carry' || stopPrompts.history.isPhase(phase))) save();
  };
  if (modal.open && !pageHistory.pages[state.id].overlay) panelTransition.leave(modal, apply);
  else apply();
}
export function initializePageHistory(restorePage) {
  history.scrollRestoration = 'manual';
  window.onpopstate = ({ state }) => {
    if (selectControl.handleBack(state)) return;
    // A second history traversal must not be swallowed by a pending exit.
    for (const dialog of [toolsDialog, modal]) {
      if (dialog.dataset.transition === 'exit') panelTransition.finish(dialog);
    }
    if (toolsDialog.open && !state?.tools)
      panelTransition.leave(toolsDialog, () => visitHistory(state, restorePage));
    else visitHistory(state, restorePage);
  };
  window.addEventListener('pagehide', () => {
    if (specialPage) return;
    // Closing an inactive tab must not replace a more recent estimate.
    const recent = recentStorage.read();
    if (recent?.run && !recentStorage.owned(pageHistory.run, recent)) saveSession();
    else save({ beforeReturn: true });
  });
  window.addEventListener(
    'scroll',
    () => {
      if (pageHistory.pages[pageHistory.id]) pageHistory.pages[pageHistory.id].scroll = scrollY;
    },
    {
      passive: true,
    },
  );
}
