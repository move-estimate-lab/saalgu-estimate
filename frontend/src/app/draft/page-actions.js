import { createIdentifier } from '../../shared/browser/identifier';
import { archiveBeforeRestart } from './archive';
import { stage } from '../../features/navigation/model/stages';
import { committed, estimateDraft } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { pageHistory } from '../../features/navigation/model/history-state';
import { draftResume } from '../../features/draft/resume-state';
import { consultationDraft } from '../../features/consultation/model/active-draft';
import { receiptAccess } from '../../features/receipt/model/access';
import { save } from '../persist-estimate';
import { draw } from '../render';
import { back, begin, beginRelatedEstimate, push } from '../page-history';
import { dismissHomeEstimate } from '../../features/plan/home';
import { setSize } from '../plan/set-size';
import { localPlan } from '../../features/draft/adapter/portable';
import { retireRecentDraft } from '../../features/draft/drafts';
import { followPage } from '../../features/navigation/controller/follow-question';
import { truck, unknown } from '@move-estimate-lab/quote-domain';
import { readHomeEstimate } from '../../features/plan/home-entry';
import { clearPhotos } from '../../features/inventory/model/photos';
import { servicesState } from '../../features/navigation/model/question-state';
import { vanFlowState } from '../../features/navigation/model/van-position';

function beginEmptyEstimate(source) {
  if (readHomeEstimate(location.search)) dismissHomeEstimate();
  if (source === 'review') {
    const original = localPlan(committed);
    beginRelatedEstimate({}, original);
    retireRecentDraft(original);
  } else estimateDraft.replace();
  clearPhotos();
  consultationDraft.session = null;
  receiptAccess.owner = questionFlow.edit = null;
  draftResume.position = null;
  questionFlow.contacting = draftResume.paused = questionFlow.trip = questionFlow.expanded = false;
  questionFlow.choosingHelp = servicesState.choosingCargo = servicesState.choosingService = false;
  vanFlowState.scopeChosenEarly = false;
  vanFlowState.step = vanFlowState.resumeAfterChange = questionFlow.sheet = '';
  questionFlow.step = stage.size;
  if (source !== 'review') {
    pageHistory.pages = {};
    pageHistory.run = createIdentifier();
    begin();
    if (source === 'chooser') push();
  }
  draftResume.choosingDraft = false;
  draw();
  save();
  followPage();
}

export function createDraftPageActions(openSheet) {
  function startNewEstimate(mode) {
    if (questionFlow.sheet !== 'newEstimate' || questionFlow.afterClose || !archiveBeforeRestart()) return;
    questionFlow.afterClose = () => {
      if (mode === 'copy') return openSheet(committed.size === truck ? 'vanScope' : 'editService');
      beginEmptyEstimate('review');
    };
    back();
  }

  return {
    newEstimate() {
      if (questionFlow.step === stage.review && !questionFlow.sheet) openSheet('newEstimate');
    },
    copyEstimate: () => startNewEstimate('copy'),
    blankEstimate: () => startNewEstimate('blank'),
    pause() {
      questionFlow.afterClose = () => {
        draftResume.paused = true;
        save();
        draw();
      };
      return back();
    },
    resume() {
      draftResume.paused = false;
      save();
      draw();
      return;
    },
    changeHomeService() {
      dismissHomeEstimate();
      draw();
      return followPage();
    },
    unknown() {
      return setSize(unknown);
    },
    startFresh() {
      if (!archiveBeforeRestart()) return;
      beginEmptyEstimate('chooser');
    },
    reset: () => beginEmptyEstimate('receipt'),
  };
}
