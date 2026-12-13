import { storedContactStep } from '../entities/estimate/adapter/review-contact';
import { stage, storedStage } from '../features/navigation/model/stages';
import { firstIncompleteQuestion } from '../features/navigation/services/question-completion';
import { committed, d, estimateDraft } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { draftResume } from '../features/draft/resume-state';
import { selectService, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { enterVanStep } from '../features/navigation/van-navigation';
import { vanFlowState } from '../features/navigation/model/van-position';
import { servicesState } from '../features/navigation/model/question-state';
import { setStorage, hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { migrate } from '../features/draft/migrate';
import { vanVisitRecovery } from '../features/navigation/services/van-journey';

// Rehydrate the saved working models before any surface is redrawn.
export function restoreVisit(key, page) {
  servicesState.choosingService = false;
  draftResume.paused = !!page.paused;
  // A new visit decides whether to offer a draft. Back restores the actual screen.
  draftResume.choosingDraft = page.choosingDraft === true;
  pageHistory.id = key;
  questionFlow.step = storedStage(page.s) ?? firstIncompleteQuestion(committed);
  questionFlow.trip = !!page.trip;
  questionFlow.contacting = storedContactStep.read(page.contacting);
  vanFlowState.step = '';
  vanFlowState.scopeChosenEarly = !!page.scopeChosenEarly;
  vanFlowState.resumeAfterChange = page.resumeAfterChange || '';
  pageHistory.parentPageId = page.parent;
  if (questionFlow.edit?.returnId && questionFlow.edit.returnId === page.edit?.returnId)
    page.edit.data = d;
  questionFlow.edit = page.edit;
  questionFlow.sheet = page.overlay;
  questionFlow.expanded = page.expanded;
  estimateDraft.activate(questionFlow.edit?.data);
  if (page.scheduleService) {
    if (page.scheduleService === '보관이사') setStorage(d, true);
    else {
      if (hasStorage(d)) setStorage(d, false);
      selectService(d, page.scheduleService);
    }
    d.serviceSource = page.scheduleSource;
  }
  questionFlow.choosingHelp = !!page.choosingHelp;
  servicesState.choosingCargo = !!page.choosingCargo;
  servicesState.choosingService =
    page.choosingService ??
    (questionFlow.step === stage.plan && !questionFlow.edit && vehicleOnly(d) && !questionFlow.sheet);
  migrate(d);
  const recovery = vanVisitRecovery(d, page, questionFlow.step);
  if (recovery.kind === 'keep') vanFlowState.step = recovery.step;
  if (recovery.kind === 'enter') enterVanStep(recovery.step);
  if (recovery.kind === 'route') questionFlow.step = recovery.step;
  if (!['lift', 'use', 'quick'].includes(questionFlow.expanded)) questionFlow.expanded = false;
}
