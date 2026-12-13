import { vanSteps } from '../../features/navigation/model/van-stages';
import { openChatTurn } from '../chat-visit';
import { enterVanStep, onVanStep } from '../../features/navigation/van-navigation';
import { vanFlowState } from '../../features/navigation/model/van-position';
import { d } from '../../features/estimate/model/draft';
import { pageHistory } from '../../features/navigation/model/history-state';
import {
  afterVanConditions,
  afterVanStop,
  afterVanSchedule,
  nextVanTripQuestion,
  missingVanStop,
} from '../../features/navigation/services/van-journey';
import { followPage, followQuestion } from '../../features/navigation/controller/follow-question';
import { showNextQuestion } from '../show-next-question';
import { save } from '../persist-estimate';
import { push, route } from '../page-history';
import { draw } from '../render';
function visitVan(step, { resume = '', chatTurn } = {}) {
  push();
  vanFlowState.resumeAfterChange = resume;
  enterVanStep(step);
  const stop = vanSteps[step].stop;
  const phase = ['origin', 'destination'].includes(step) ? 'search' : 'address';
  pageHistory.pages[pageHistory.id] = {
    chatTurn,
    placePhase: stop !== undefined && d['check' + stop] ? 'carry' : phase,
  };
  showNextQuestion();
  save();
}
function returnToVanStep(step) {
  let key = pageHistory.parentPageId,
    distance = 1;
  while (key && pageHistory.pages[key]) {
    const page = pageHistory.pages[key];
    if (page.vanStep === step && !page.overlay && !page.edit) {
      save();
      history.go(-distance);
      return;
    }
    key = page.parent;
    distance++;
  }
  visitVan(step);
}
function followVanRoute(action) {
  switch (action.kind) {
    case 'visit':
      return visitVan(action.step, { resume: action.resume });
    case 'return':
      return returnToVanStep(action.step);
    case 'route':
      return route(action.step);
    case 'incomplete-schedule':
      draw(false);
      return followQuestion(document.querySelector('#staffChoices:not([hidden])') || document.querySelector('#dateQuestion'));
  }
}

function continueVanConditions() {
  return followVanRoute(afterVanConditions(d, vanFlowState));
}

function afterVanAddress(index) {
  return followVanRoute(afterVanStop(d, vanFlowState, index));
}

function applyVanChoice(update) {
  if (update(d) === false) return;
  return continueVanChoice();
}

function continueVanChoice() {
  const missing = missingVanStop(d);
  vanFlowState.scopeChosenEarly = !!missing;
  if (missing && missing === vanFlowState.step) {
    draw(false);
    save();
    return followPage();
  }
  if (missing) return visitVan(missing);
  continueVanConditions();
}
// An earlier date or time can be revised after the customer answered
// the ride question. Reuse the same continuation as after a cargo edit.
export function continueVanTrip() {
  const next = nextVanTripQuestion(d);
  if (next === 'review') return finishVanPlan();
  if (onVanStep('schedule')) return openChatTurn(next);
  return visitVan('schedule', { chatTurn: next === 'schedule' ? undefined : next });
}

function finishVanPlan() {
  return followVanRoute(afterVanSchedule(d));
}

export { visitVan, continueVanConditions, afterVanAddress, applyVanChoice, continueVanChoice, finishVanPlan };
