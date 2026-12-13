import { asksHouseholdInventory } from '../../../entities/inventory/model/packing-check';
import {vanSteps} from '../model/van-stages';
import { truck, vehicleOnly } from '@move-estimate-lab/quote-domain';

// Steps describe the itinerary, not elapsed time. The route is unknown until size is chosen.
// A building can require several questions within the same address step.
function estimateItinerary(data, vanItinerary) {
  if (data.size === truck && vanItinerary)
    return ['size', ...new Set(Object.values(vanSteps).map(step => step.progress)), 'review'];
  return [
    'size',
    ...(data.size === truck ? ['cargo'] : []),
    'service',
    ...(vehicleOnly(data) ? ['origin', 'schedule'] : ['schedule', 'origin']),
    'destination',
    ...(asksHouseholdInventory(data) ? ['cargo'] : []),
    'review',
  ];
}

function questionProgress(data, vanItinerary, { step, part = 0 }) {
  const steps = estimateItinerary(data, vanItinerary);
  const position = steps.indexOf(step) + 1;
  const units = steps.length * 6;
  const filled = step === 'review' ? units : (position - 1) * 6 + 1 + part;
  const label = step === 'size' ? '첫 질문' : position + ' / ' + steps.length;
  return {
    units,
    filled,
    label,
  };
}

export { questionProgress };
