import { editStage, stage, stopForStage, type EstimateStage } from '../model/stages';

interface EditRequest {
  action: string;
  currentStage: EstimateStage;
  van: boolean;
  fromAnswer: boolean;
}

// The invoking control supplies its context; the target never depends on rendered fields.
export function editDestination({ action, currentStage, van, fromAnswer }: EditRequest) {
  const serviceOnly = action === 'editService';
  const dateOnly = action === 'revisedate';
  const carryDetailsOnly = action === 'originExtras';
  const target = serviceOnly || dateOnly || action === 'revisecargo'
    ? stage.plan : carryDetailsOnly ? stage.origin : editStage(action);
  if (target === undefined) return;
  if (target === stage.size) return { kind: 'size-sheet' as const };
  const placePhase = carryDetailsOnly ? 'carryDetails'
    : stopForStage(target) === undefined ? undefined : fromAnswer ? 'carry' : 'search';
  return {
    kind: 'page' as const,
    target,
    placePhase,
    edit: { serviceOnly, dateOnly, carryDetailsOnly, fromSchedule: serviceOnly && currentStage === stage.plan && !van },
  };
}
