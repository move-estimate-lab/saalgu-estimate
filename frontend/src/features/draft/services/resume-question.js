import { asksHouseholdInventory } from '../../../entities/inventory/model/packing-check';
import { stage, stopForStage, resumableQuestion } from '../../navigation/model/stages';
import { firstIncompleteQuestion } from '../../navigation/services/question-completion';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';

// A customer can correct the first street while composing a later reply.
// The new building still needs its own floor and transport. The review
// already points to them, and the same completion check still guards intake.
function interruptedByStopEdit(data, saved, firstIncomplete) {
  const index = stopForStage(firstIncomplete);
  if (index === undefined || !data['a' + index] || saved.contacting) return false;
  if (saved.step === stage.review) return true;
  if (saved.step === stage.packingInventory) return asksHouseholdInventory(data);
  return index === 0 && saved.step === stage.destination && Boolean(saved.placePhase || saved.chatStreet);
}

export function resumeQuestion(data, saved) {
  const firstIncomplete = firstIncompleteQuestion(data);
  const step = interruptedByStopEdit(data, saved, firstIncomplete)
    ? saved.step
    : resumableQuestion(saved.step, firstIncomplete, asksHouseholdInventory(data));
  const trip =
    step === stage.destination &&
    vehicleOnly(data) &&
    (saved.trip ?? !(data.date || data.dateDeferred || data.a1 || data.pending));
  return { step, trip };
}
