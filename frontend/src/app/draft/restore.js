import { isInventoryReply } from '../../entities/inventory/model/turns';
import { storedContactStep } from '../../entities/estimate/adapter/review-contact';
import { createIdentifier } from '../../shared/browser/identifier';
import { stage } from '../../features/navigation/model/stages';
import { resumeQuestion } from '../../features/draft/services/resume-question';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { committed, estimateDraft, d } from '../../features/estimate/model/draft';
import { draftResume } from '../../features/draft/resume-state';
import { vanFlowState } from '../../features/navigation/model/van-position';
import { begin } from '../page-history';
import { pageHistory } from '../../features/navigation/model/history-state';
import { servicesState } from '../../features/navigation/model/question-state';
import { archiveCurrentEstimate } from './archive';
import { replyPosition } from '../../features/draft/adapter/conversation-position';
import { deviceDraft } from '../../features/draft/adapter/device-draft';
import { leaveTools, closeTools, openInventoryTurn } from '../tool-panels';
import { toolsDialog } from '../../features/shell/workspace/tool-host';
import { clearPhotos } from '../../features/inventory/model/photos';
import { originDeferred } from '../../entities/address/model/place';
import { migrate } from '../../features/draft/migrate';
import { truck } from '@move-estimate-lab/quote-domain';
import { resumeVanStep } from '../../features/navigation/services/van-journey';
import { enterVanStep } from '../../features/navigation/van-navigation';
import { consultationDraft } from '../../features/consultation/model/active-draft';
import { modal } from '../../features/shell/workspace/host-elements';
import { draw } from '../render';
import { openReviewChecklist } from '../../features/review/controller/checklist-position';
import { followPage } from '../../features/navigation/controller/follow-question';

function restorePlan(entry) {
  const x = deviceDraft.answers(entry);
  const resume = deviceDraft.position(entry);
  // Keep the dialog and its history entry intact if the current plan cannot be saved.
  archiveCurrentEstimate();
  if (toolsDialog.open) return leaveTools(() => applyRestoredPlan(x, resume));
  applyRestoredPlan(x, resume);
}

function applyRestoredPlan(x, resume, { showChecks = false } = {}) {
  const sameSession = x === committed;
  draftResume.choosingDraft = false;
  const { step } = resume;
  closeTools();
  if (!sameSession) clearPhotos();
  estimateDraft.replace(structuredClone(x));
  questionFlow.contacting = false;
  if (originDeferred(d) && resume.savedOrigin) d.savedOrigin = structuredClone(resume.savedOrigin);
  if (d.pending) {
    if (resume.savedDestination) d.savedDestination = structuredClone(resume.savedDestination);
    if (resume.quickPending) d.quickPending = true;
    if (resume.area) d.area = resume.area;
  }
  migrate(d);
  Object.assign(questionFlow, resumeQuestion(d, resume));
  questionFlow.edit = null;
  questionFlow.sheet = '';
  questionFlow.expanded = false;
  draftResume.paused = false;
  servicesState.choosingService = questionFlow.step === stage.plan && !!resume.choosingService;
  servicesState.choosingCargo = questionFlow.step === stage.plan && d.size === truck && !!resume.cargo;
  questionFlow.choosingHelp = false;
  pageHistory.parentPageId = null;
  vanFlowState.step = '';
  vanFlowState.scopeChosenEarly = !!resume.scopeChosenEarly;
  vanFlowState.resumeAfterChange = resume.resumeAfterChange || '';
  const stepToResume = questionFlow.step === stage.review ? '' : resumeVanStep(d, resume.vanStep);
  if (stepToResume) enterVanStep(stepToResume);
  questionFlow.contacting = questionFlow.step === stage.review && storedContactStep.read(resume.contacting);
  if (!sameSession) {
    consultationDraft.session = null;

    pageHistory.run = createIdentifier();
  }
  pageHistory.pages = {};
  modal.close();
  const sameStep = questionFlow.step === step && (!vanFlowState.step || vanFlowState.step === resume.vanStep);
  if (sameStep && ['lift', 'use', 'quick'].includes(resume.expanded)) questionFlow.expanded = resume.expanded;
  begin(sameStep ? replyPosition(resume) : {});
  draw(true, { restoring: true });
  followPage();
  if (showChecks) openReviewChecklist();
  if (sameStep && resume.pendingItems) {
    const { turn } = resume.pendingItems;
    if (isInventoryReply(turn) && (questionFlow.step === stage.packingInventory || vanFlowState.step === 'cargo'))
      openInventoryTurn(turn, resume.pendingItems);
  }
}

export { restorePlan, applyRestoredPlan };
