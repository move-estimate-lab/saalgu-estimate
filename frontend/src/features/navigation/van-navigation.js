import { stage } from './model/stages';
import { truck } from '@move-estimate-lab/quote-domain';
import { d } from '../estimate/model/draft';
import { pageHistory } from './model/history-state';
import { questionFlow } from './model/question-flow';
import { vanFlowState } from './model/van-position';
import { servicesState } from './model/question-state';
import { precedingVanStep, vanSteps } from './model/van-stages';

function onVanStep(...steps) {
  return (
    !questionFlow.edit &&
    d.size === truck &&
    !!vanFlowState.step &&
    (!steps.length || steps.includes(vanFlowState.step))
  );
}
function enterVanStep(step) {
  vanFlowState.step = step;
  questionFlow.step = vanSteps[step].page;
  servicesState.choosingCargo = step === 'cargo';
  servicesState.choosingService = step === 'scope';
  questionFlow.choosingHelp = false;
  questionFlow.trip = false;
  questionFlow.expanded = false;
  questionFlow.contacting = false;
}
// A draft restored in a fresh tab has no browser history to pop.
function previousVanStep() {
  const prior = precedingVanStep(d, vanFlowState.step);
  if (prior) {
    enterVanStep(prior);
    pageHistory.pages[pageHistory.id].placePhase =
      vanSteps[prior].stop !== undefined ? 'carry' : 'address';
  } else {
    vanFlowState.step = '';
    questionFlow.step = stage.size;
  }
}

export { enterVanStep, onVanStep, previousVanStep };
