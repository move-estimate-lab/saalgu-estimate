import { answerSession } from '../answer-session';
import { stage, stageBefore } from '../../features/navigation/model/stages';
import { continueVanChoice } from './van-flow';
import { onVanStep } from '../../features/navigation/van-navigation';
import { closeTools, leaveTools } from '../tool-panels';
import { d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { editingServiceOnly } from '../../features/plan/current-question';
import { servicesState } from '../../features/navigation/model/question-state';
import { hasAnsweredSchedule, planReady } from '../../entities/plan/model/conditions';
import { doneEdit, pushServiceChoice, route, startEdit } from '../page-history';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';
import { save } from '../persist-estimate';
import { draw } from '../render';
import { focusPoint } from '../../shared/browser/focus';
import { followQuestion } from '../../features/navigation/controller/follow-question';
function applyPlanChoice(type, update, { panel = true } = {}) {
  const owner = answerSession.scope;
  if (panel && owner) {
    return leaveTools(() => {
      closeTools();
      if (answerSession.scope === owner) owner.changes.publish();
    }, () => {
      if (answerSession.scope !== owner) return false;
      update(owner.data);
    });
  }
  const previousType = d.type;
  const previousSource = d.serviceSource;
  const van = panel && onVanStep();
  const editingFromLaterStep = panel && !van && stageBefore(stage.plan, questionFlow.step);
  const needsEditDraft = editingFromLaterStep && !questionFlow.edit;

  // A recommendation opened from the estimate starts a cancellable edit.
  // All other selections already have an owning draft and can be saved immediately.
  function commitPanelAnswer() {
    if (!needsEditDraft) {
      update(d);
      save();
    }
  }
  function continueSelection() {
    if (panel) closeTools();
    if (van) return continueVanChoice();
    if (questionFlow.step === stage.plan && !servicesState.choosingCargo)
      pushServiceChoice(type, previousType, previousSource);
    if (needsEditDraft) startEdit();
    if (!panel || needsEditDraft) update(d);
    // Choosing a priced option on an existing estimate answers the service
    // question. A previously supplied date (including deferred) stays valid.
    if (needsEditDraft && questionFlow.step === stage.review && planReady(d)) return doneEdit();
    if (editingFromLaterStep) {
      questionFlow.step = stage.plan;
      questionFlow.expanded = false;
    }
    servicesState.choosingCargo = false;
    servicesState.choosingService = false;
    return showSelectedPlan(panel);
  }
  return panel ? leaveTools(continueSelection, commitPanelAnswer) : continueSelection();
}

function showSelectedPlan(panel) {
  if (!questionFlow.edit && !onVanStep() && planReady(d) && hasAnsweredSchedule(d))
    return route(stage.origin);
  if (vehicleOnly(d) && !questionFlow.edit) {
    servicesState.choosingService = true;
    return route(stage.origin);
  }
  save();
  if (!panel && editingServiceOnly()) {
    draw(false);
    const kitchen = document.querySelector('#staffChoices[data-layout=edit]');
    if (kitchen) return followQuestion(kitchen);
    return focusPoint(document.querySelector('.service-editor [aria-pressed=true]'));
  }
  draw();
  followQuestion(
    document.querySelector('#helperQuestion') || document.querySelector('#staffChoices:not([hidden])') || document.querySelector('#dateQuestion') || document.querySelector('.question'),
  );
}
export { applyPlanChoice };
