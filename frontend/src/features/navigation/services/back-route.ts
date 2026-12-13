import { stopPrompts } from '../../../entities/address/model/stop-prompts';
import type { InventoryTurn } from '../../../entities/inventory/model/turns';
import { asksHouseholdInventory } from '../../../entities/inventory/model/packing-check';
import { stage, previousQuestion, stopForStage, type EstimateStage } from '../model/stages';
import { truck, vehicleOnly } from '@move-estimate-lab/quote-domain';

interface Visit {
  parent?: string | null;
  placePhase?: string;
  manualFloor?: boolean;
  depth?: number;
  usedLookup?: boolean;
}
interface BackContext {
  estimate: { size?: string; type?: string; a0?: string; a1?: string };
  step: EstimateStage;
  trip: boolean;
  vanStep: string;
  carryVisible: boolean;
  visit?: Visit;
}
type Destination =
  | { kind: 'place'; phase: 'address' | 'floor' | 'carry' | 'search' }
  | { kind: 'van-previous' | 'van-schedule' | 'stay' }
  | { kind: 'question'; step: number; trip: boolean };

export function fallbackDestination({
  estimate,
  step,
  trip,
  vanStep,
  carryVisible,
  visit,
}: BackContext): Destination {
  if (stopForStage(step) !== undefined && !trip) {
    const phase = visit?.placePhase;
    if (phase === 'carryNote' || stopPrompts.history.isPhase(phase)) return { kind: 'place', phase: 'carry' };
    if (phase === 'carry' || (!phase && carryVisible)) return { kind: 'place', phase: visit?.manualFloor ? 'floor' : 'address' };
    if ((phase === 'floor' || visit?.manualFloor) && !['loading', 'unloading'].includes(vanStep))
      return { kind: 'place', phase: 'address' };
    if (
      vanStep !== 'loading' &&
      vanStep !== 'unloading' &&
      phase !== 'search' &&
      (step === stage.origin ? estimate.a0 : estimate.a1)
    )
      return { kind: 'place', phase: 'search' };
  }
  if (vanStep) return { kind: 'van-previous' };
  const previous = previousQuestion(step, asksHouseholdInventory(estimate));
  if (previous === stage.destination && estimate.size === truck) return { kind: 'van-schedule' };
  if (step === stage.size || step === stage.receipt) return { kind: 'stay' };
  if (step === stage.destination && vehicleOnly(estimate) && !trip)
    return { kind: 'question', step, trip: true };
  return previous === undefined ? { kind: 'stay' } : { kind: 'question', step: previous, trip: false };
}

export function editReturnDistance(pages: Record<string, Visit>, current: string, target: string) {
  const visited = new Set<string>();
  let id: string | null | undefined = current;
  while (id && id !== target && pages[id] && !visited.has(id)) {
    visited.add(id);
    id = pages[id].parent;
  }
  return id === target ? visited.size : 0;
}

interface ToolRoute {
  page: string;
  value?: string;
  comparison?: string | null;
  inventoryTurn?: InventoryTurn;
}
export function toolDestination(path: ToolRoute[], next: ToolRoute) {
  const index = path.findLastIndex(
    (entry) =>
      entry.page === next.page && entry.value === next.value && entry.comparison === next.comparison && entry.inventoryTurn === next.inventoryTurn,
  );
  if (index < 0) return { kind: 'push' } as const;
  if (index === path.length - 1) return { kind: 'current' } as const;
  return { kind: 'back', distance: index + 1 - path.length } as const;
}
