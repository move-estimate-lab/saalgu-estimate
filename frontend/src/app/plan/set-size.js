import { archiveBeforeRestart } from '../draft/archive';
import { stage } from '../../features/navigation/model/stages';
import { changesMoveKind } from '../../entities/plan/model/conditions';
import { missingVanStop } from '../../features/navigation/services/van-journey';
import { d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { pageHistory } from '../../features/navigation/model/history-state';
import { currentHomeEstimate, dismissHomeEstimate } from '../../features/plan/home';
import { selectService, truck } from '@move-estimate-lab/quote-domain';
import { servicesState } from '../../features/navigation/model/question-state';
import { applyPlanAnswer } from '../../entities/plan/services/selection';
import { save } from '../persist-estimate';
import { visitVan } from './van-flow';
import { enterVanStep } from '../../features/navigation/van-navigation';
import { vanFlowState } from '../../features/navigation/model/van-position';
import { showNextQuestion } from '../show-next-question';
import { back, beginRelatedEstimate, doneEdit, route } from '../page-history';
function setSize(v) {
  const entry = currentHomeEstimate();
  if (!questionFlow.step && !questionFlow.edit && !questionFlow.sheet && !d.size) {
    if (!archiveBeforeRestart()) return;
    if (entry?.type && v !== truck) selectService(d, entry.type);
    if (entry) dismissHomeEstimate();
  }
  if (!questionFlow.edit && changesMoveKind(d, v)) {
    const next = structuredClone(d);
    applyPlanAnswer(next, { kind: 'size', value: v });
    const switchJourney = () => {
      beginRelatedEstimate(next);
      vanFlowState.step = vanFlowState.resumeAfterChange = '';
      vanFlowState.scopeChosenEarly = servicesState.choosingCargo = questionFlow.choosingHelp = false;
      questionFlow.trip = questionFlow.expanded = questionFlow.contacting = false;
      if (v === truck) enterVanStep(missingVanStop(d) || 'scope');
      else {
        servicesState.choosingService = true;
        questionFlow.step = stage.plan;
      }
      showNextQuestion();
      save();
    };
    if (!questionFlow.sheet) return switchJourney();
    questionFlow.afterClose = switchJourney;
    return back();
  }
  applyPlanAnswer(d, { kind: 'size', value: v });
  save();
  if (questionFlow.sheet) {
    pageHistory.pages[pageHistory.parentPageId].edit = questionFlow.edit;
    return back();
  }
  if (questionFlow.edit) return doneEdit();
  vanFlowState.scopeChosenEarly = false;
  if (v === truck) return visitVan('origin');
  route(stage.plan);
}
export { setSize };
