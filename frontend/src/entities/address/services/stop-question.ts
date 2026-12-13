import { stopPrompts } from '../model/stop-prompts';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';
import type { EstimateForm, StopNumber } from '../../estimate/model/form';
import { validateStopFloor } from './floor-editor';
import { hasFloor } from '../model/floor';
import { canFinishFloorEdit } from '../model/transport';

interface AddressVisit {
  placePhase?: string;
  manualFloor?: boolean;
}
interface AddressEdit {
  floorOnly?: boolean;
  detailOnly?: boolean;
  transportOnly?: boolean;
}
interface StopContext {
  estimate: EstimateForm & { quickPending?: boolean };
  index: StopNumber;
  edit?: AddressEdit | null;
  visit?: AddressVisit;
  vanStep?: string;
}

export function stopQuestion({ estimate, index, edit, visit, vanStep }: StopContext) {
  const phase = visit?.placePhase;
  const pending = index === 1 && estimate.pending;
  const address = estimate[`a${index}`];
  if (vanStep === 'origin' || vanStep === 'destination') {
    if (pending && !estimate.quickPending) return 'pending';
    return phase === 'address' && address ? 'vanUnit' : 'search';
  }
  if (phase === 'search') return 'search';
  if (pending) return edit || !estimate.quickPending ? 'pending' : 'search';
  if (!address) return 'search';
  if (vehicleOnly(estimate)) return 'handoff';
  if (hasFloor(estimate, index)) {
    if (phase === 'carryNote' || stopPrompts.history.isPhase(phase)) return phase;
    if (edit?.transportOnly || phase === 'carry' || (!phase && !edit && estimate[`way${index}`]))
      return 'carry';
  }
  if (vanStep === 'loading' || vanStep === 'unloading' || edit?.floorOnly || phase === 'floor' || visit?.manualFloor)
    return 'floor';
  return 'unit';
}

export function stopContinue(context: StopContext) {
  const question = stopQuestion(context);
  if (question === 'unit') return { action: 'enterFloor', label: '다음' } as const;
  if (question !== 'floor') return;
  const { estimate, index, edit } = context;
  const finish = canFinishFloorEdit(estimate, index, edit);
  const floorError = validateStopFloor(estimate, index);
  if (floorError) return {
    action: 'validateFloor',
    label: finish ? '수정 저장하기' : '다음',
    error: floorError,
  } as const;
  return finish
    ? { action: 'save', label: '수정 저장하기' } as const
    : { action: 'enterCarry', label: '운반 방법 선택하기' } as const;
}
