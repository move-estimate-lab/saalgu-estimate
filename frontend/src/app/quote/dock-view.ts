import { deferredScope } from '@move-estimate-lab/quote-domain/selection';
import { staffSession } from '../staff-session';
import { stage, stopForStage } from '../../features/navigation/model/stages';
import type { PriceDockView } from '../../features/quote/ui/PriceDock';
import { d } from '../../features/estimate/model/draft';
import { draftResume } from '../../features/draft/resume-state';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { currentPlanQuestion } from '../../features/plan/current-question';
import { scheduleOptions } from '../../features/plan/services/question';
import { currentChatTurn } from '../navigation/current-conversation';
import { onVanStep } from '../../features/navigation/van-navigation';
import { vanFlowState } from '../../features/navigation/model/van-position';
import { estimate } from '../../entities/quote/preview';

export function currentDockView(quote: ReturnType<typeof estimate> | null): PriceDockView | null {
  if (staffSession.current) return null;
  if (draftResume.paused || onVanStep('scope')) return null;
  if (onVanStep('origin', 'destination')) return { kind: 'address', data: d, quote };
  if (questionFlow.step === stage.size || questionFlow.step === stage.receipt) return null;
  const plan = questionFlow.step === stage.plan ? currentPlanQuestion() : undefined;
  if (plan === 'scope' || (plan === 'inventory' && !onVanStep('cargo'))) return null;
  if (plan === 'kitchen') return { kind: 'packing', data: d, quote };
  if (plan === 'help' && !onVanStep()) return { kind: 'helper', data: d, quote };
  const turn = currentChatTurn();
  const stop = stopForStage(questionFlow.step);
  const schedule = plan === 'schedule' && (!turn || turn === 'schedule') &&
    scheduleOptions(d, { editing: !!questionFlow.edit, vanSchedule: onVanStep('schedule'), storageLabel: '' }).inlineDate;
  const inventory = turn === 'cargo' || (!turn && (questionFlow.step === stage.packingInventory || onVanStep('cargo')));
  return {
    kind: schedule ? 'schedule' : inventory ? 'inventory' : questionFlow.contacting ? 'contact' : 'estimate',
    data: d,
    compareRates: questionFlow.step === stage.review && deferredScope(d),
    quote: quote || estimate(d),
    streetInput: stop !== undefined && turn === 'address' + stop ? stop : undefined,
    vanStep: onVanStep() ? vanFlowState.step : '',
  };
}
