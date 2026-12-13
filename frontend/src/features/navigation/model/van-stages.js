import { truck, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { stage } from './stages';
// The insertion order is the address-first itinerary. Stop-specific carrying questions
// disappear when the customer only needs a vehicle or that address was deferred.
export const vanSteps = {
  origin: { progress: 'origin', page: stage.origin, title: '출발지' },
  destination: { progress: 'destination', page: stage.destination, title: '도착지' },
  scope: { progress: 'service', page: stage.plan, title: '운반 도움' },
  loading: { progress: 'service', page: stage.origin, title: '출발지 운반', stop: 0 },
  unloading: { progress: 'service', page: stage.destination, title: '도착지 운반', stop: 1 },
  cargo: { progress: 'cargo', page: stage.plan, title: '옮길 짐' },
  schedule: { progress: 'schedule', page: stage.plan, title: '이사 일정' },
};

export function canVisitVan(data, step) {
  if (data.size !== truck || !Object.hasOwn(vanSteps, step)) return false;
  const stop = vanSteps[step].stop;
  if (stop === undefined) return true;
  return !vehicleOnly(data) && !!data['a' + stop] && !(stop === 1 && data.pending);
}

export function precedingVanStep(data, current) {
  const order = Object.keys(vanSteps).filter((step) => canVisitVan(data, step));
  return order[order.indexOf(current) - 1];
}
