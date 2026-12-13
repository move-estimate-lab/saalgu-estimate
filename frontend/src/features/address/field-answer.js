import { stopChoices, stopNumbers } from '@move-estimate-lab/quote-domain/estimate-record';
import { floorUnknown } from '@move-estimate-lab/quote-domain';
import { stopAnswers } from '../../entities/address/services/answers';

const stopField = /^(detail|f|way|lift|use|handoff|n)([01])$/;
const choiceFields = new Map(stopNumbers.flatMap(index =>
  stopChoices.fields.map(field => [field + index, { field, index }]),
));

export function isStopField(key) {
  return key === 'area' || choiceFields.has(key) || stopField.test(key);
}

export function writeStopField(data, key, input) {
  const value = input.trim();
  if (key === 'area') return stopAnswers.area(data, value);
  const choice = choiceFields.get(key);
  if (choice) return stopAnswers.choice(data, choice, value);
  const stop = stopField.exec(key);
  if (!stop) throw new Error('Unknown stop field: ' + key);
  const index = Number(stop[2]);
  if (stop[1] === 'detail')
    return stopAnswers.unit(data, index, value);
  if (stop[1] === 'f') return stopAnswers.floor(data, index, value, floorUnknown(value));
  if (stop[1] === 'way') return stopAnswers.transport(data, index, value);
  if (stop[1] === 'handoff') return stopAnswers.handoff(data, index, value);
  if (stop[1] === 'n') return stopAnswers.note(data, index, value);
  return stopAnswers.equipment(data, index, stop[1], value);
}
