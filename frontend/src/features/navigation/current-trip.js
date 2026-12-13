import { stage } from './model/stages';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';
import { d } from '../estimate/model/draft';
import { questionFlow } from './model/question-flow';

export function showingTrip() {
  return (
    questionFlow.step === stage.destination && !questionFlow.edit && vehicleOnly(d) && questionFlow.trip
  );
}
