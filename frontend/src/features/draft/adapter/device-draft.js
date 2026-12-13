import { localPlan, planSnapshot } from './portable';
import { savedPosition } from './conversation-position';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';
import { addressKeys, stopNumbers } from '@move-estimate-lab/quote-domain/estimate-record';
import { stage } from '../../navigation/model/stages';

// Answers for a temporarily inactive service stay beside the local snapshot.
// Never merge them into the quote, comparison, share or staff envelope.
const localAnswers = [
  'largeItemStatus',
  'looseItemStatus',
  'looseBoxCount',
  'looseBreakdown',
  'savedPickup',
  'savedCargo',
  'storageKitchen',
  'serviceDrafts',
  'rideRequested',
  'rideDeferred',
  'addressDraft',
  'savedOrigin',
  'savedDestination',
  'quickPending',
  'area',
];

function pick(source, keys) {
  return Object.fromEntries(keys.filter((key) => source?.[key] != null).map((key) => [key, source[key]]));
}

function inactiveAnswers(source, active) {
  const keys = vehicleOnly(active) ? addressKeys(active) : ['helpers', 'handoff', 'baseline'];
  const allowed = [...localAnswers, ...stopNumbers.flatMap((index) => keys.map((key) => key + index))];
  return pick(
    source,
    allowed.filter((key) => !Object.hasOwn(active, key)),
  );
}

function capture({ source, active, position }) {
  const inactive = inactiveAnswers(source, active);
  const unfinished = position?.step != null && position.step !== stage.review && position.step !== stage.receipt;
  return {
    ...(Object.keys(inactive).length && { inactive }),
    ...(unfinished && { resume: savedPosition(position) }),
  };
}

function answers({ data, inactive }) {
  return { ...inactiveAnswers(inactive, data), ...data };
}

function recent({ run, source, position }) {
  const data = localPlan(source);
  // The open search belongs to a local draft, never an accepted address.
  if (source.addressDraft) data.addressDraft = source.addressDraft;
  return { run, data, ...position, ...capture({ source, active: data }) };
}

function archived({ source, price, position }) {
  const snapshot = planSnapshot(source, price);
  return {
    ...snapshot,
    ...capture({ source, active: snapshot.data, position }),
    ...(position?.step === stage.review && !position.contacting && { reviewSeen: true }),
  };
}

function position(entry) {
  return entry.resume ?? (entry.reviewSeen ? { step: stage.review } : {});
}

export const deviceDraft = { recent, archived, answers, position };
