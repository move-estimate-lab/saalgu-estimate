import { stopPrompts } from '../../entities/address/model/stop-prompts';
import { stopView } from './adapter/stop-view';
import { d } from '../estimate/model/draft';
import { questionFlow } from '../navigation/model/question-flow';
import { pageHistory } from '../navigation/model/history-state';
import { onVanStep } from '../navigation/van-navigation';
import { vanFlowState } from '../navigation/model/van-position';
import { stopContinue, stopQuestion } from '../../entities/address/services/stop-question';

function context(index) {
  return {
    estimate: d,
    index,
    edit: questionFlow.edit,
    visit: pageHistory.pages[pageHistory.id],
    vanStep: onVanStep() ? vanFlowState.step : undefined,
  };
}

export function currentStopQuestion(index) {
  return stopQuestion(context(index));
}

export function currentStopContinue(index) {
  return stopContinue(context(index));
}

export function showingCarry(index) {
  const question = currentStopQuestion(index);
  return question === 'carry' || stopPrompts.history.isPhase(question);
}

export function reusableStreet(index) {
  return index === 0 ? d.a0 || d.savedOrigin?.a0 : d.pending ? d.savedDestination?.a1 : d.a1;
}

export function currentStopView(index) {
  return stopView(context(index), reusableStreet(index));
}
