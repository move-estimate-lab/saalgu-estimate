import { recordMoveDate } from '../../entities/schedule/services/update-move-date';
import { applyPlanAnswer } from '../../entities/plan/services/selection';
import { isStopField, writeStopField } from '../../features/address/field-answer';
import { tripText } from '../../entities/schedule/model/requested-time';
import { setRideChoice } from '../../entities/plan/model/van-trip';

// Route a form control to the policy that owns its answer.
export function writeEstimateField(data, key, value) {
  if (isStopField(key)) return writeStopField(data, key, value);
  if (tripText.isField(key)) return tripText.write(data, key, value);
  switch (key) {
    case 'date': return recordMoveDate(data, value.trim());
    case 'type': return applyPlanAnswer(data, { kind: 'scope', value: value.trim() }, { serviceOnly: true });
    case 'size': return applyPlanAnswer(data, { kind: 'size', value: value.trim() });
    case 'rideRequested': return setRideChoice(data, value);
    default: data[key] = value.trim();
  }
}
