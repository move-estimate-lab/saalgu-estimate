import { truck, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { complete, hasFloor } from '../../../entities/address/model/place';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { planReady } from '../../../entities/plan/model/conditions';
import { answerStages, stage, stopForStage, stageForStop, type EstimateStage } from '../model/stages';

const answered: Record<(typeof answerStages)[number], (data: EstimateForm) => boolean> = {
  [stage.size]: (data) => Boolean(data.size),
  [stage.plan]: planReady,
  [stage.origin]: (data) => complete(data, 0),
  [stage.destination]: (data) => complete(data, 1),
};

export function firstIncompleteQuestion(data: EstimateForm): EstimateStage {
  return answerStages.find((id) => !answered[id](data)) ?? stage.review;
}

// A changed service can reuse a whole address or only its street and unit.
// Never skip the inventory confirmation, even when both stops are complete.
export function householdVisit(estimate: EstimateForm, requested: EstimateStage) {
  const start = stopForStage(requested);
  if (start === undefined || estimate.size === truck || vehicleOnly(estimate)) return;
  for (const index of [0, 1] as const) {
    if (index < start || complete(estimate, index)) continue;
    const step = stageForStop(index);
    if (!estimate[`a${index}`]) return { step, placePhase: 'search' };
    if (estimate[`check${index}`] && hasFloor(estimate, index)) return { step, placePhase: 'carry' };
    const unitKnown = estimate[`detail${index}`] !== undefined || hasFloor(estimate, index);
    return { step, placePhase: unitKnown ? 'floor' : 'address' };
  }
  return { step: stage.packingInventory };
}
