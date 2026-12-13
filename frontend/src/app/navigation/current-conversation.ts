import { activeQuestion } from '../../features/conversation/services/active-question';
import { d } from '../../features/estimate/model/draft';
import { currentStopQuestion } from '../../features/address/current-phase';
import { currentPlanQuestion } from '../../features/plan/current-question';
import { onVanStep } from '../../features/navigation/van-navigation';
import { editorRequestId } from '../../features/shell/workspace/route';
import { pageHistory } from '../../features/navigation/model/history-state';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { stage, stopForStage } from '../../features/navigation/model/stages';
import { vanFlowState } from '../../features/navigation/model/van-position';
import { showingTrip } from '../../features/navigation/current-trip';
import type { vanSteps } from '../../features/navigation/model/van-stages';

export function reviewingItemWork() {
  return pageHistory.pages[pageHistory.id]?.chatTurn === 'reviewItemWork';
}

export function currentConversation() {
  const { step, edit, contacting } = questionFlow;
  const index = stopForStage(step);
  return activeQuestion(d, {
    stage: step,
    reply: pageHistory.pages[pageHistory.id]?.chatTurn,
    vanStep: onVanStep() ? (vanFlowState.step as keyof typeof vanSteps) : undefined,
    phase: index === undefined ? undefined : currentStopQuestion(index),
    plan: step === stage.plan ? currentPlanQuestion() : undefined,
    routeEdit: index !== undefined && edit?.routeStop === index,
    editing: Boolean(editorRequestId || edit),
    trip: showingTrip(),
    contact: contacting ? contacting.kind : undefined,
  });
}

export function currentChatTurn() {
  return currentConversation().turn;
}
