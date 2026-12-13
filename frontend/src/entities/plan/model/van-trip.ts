import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { truck } from '@move-estimate-lab/quote-domain';
import { needsPickupTime } from '@move-estimate-lab/quote-domain/estimate-record';
import type { EstimateForm } from '../../estimate/model/form';

export function offersPickup(estimate: EstimateForm) {
  return estimate.size === truck || needsPickupTime(estimate);
}

export const rideChoices = [
  { value: 'yes', label: '동승을 희망해요', short: '동승 희망', summary: '희망' },
  { value: 'no', label: '따로 이동할게요', short: '따로 이동', summary: '따로 이동' },
  { value: 'later', label: '아직 미정이에요', short: '아직 미정', summary: '미정' },
] as const;

export type RideChoice = (typeof rideChoices)[number]['value'];

export function rideAnswer(estimate: EstimateForm) {
  if (estimate.rideDeferred) return rideChoices[2];
  if (estimate.rideRequested === true) return rideChoices[0];
  if (estimate.rideRequested === false) return rideChoices[1];
}

export function tripRequests(estimate: EstimateForm) {
  const rows: { label: string; value: string }[] = [];
  if (!offersPickup(estimate)) return rows;
  // Storage times belong beside their respective dates.
  if (!hasStorage(estimate)) {
    if (estimate.pickupTime) rows.push({ label: '희망 픽업', value: estimate.pickupTime });
    else if (estimate.pickupTime === '' && !needsPickupTime(estimate))
      rows.push({ label: '희망 픽업 시간', value: '미정' });
  }
  const ride = estimate.size === truck && rideAnswer(estimate);
  if (ride) rows.push({ label: '트럭 동승', value: ride.summary });
  return rows;
}

export function tripRequestLines(estimate: EstimateForm) {
  return tripRequests(estimate).map(({ label, value }) => label + ' · ' + value);
}

export function setRideChoice(estimate: EstimateForm, choice: RideChoice) {
  if (choice === 'later') {
    estimate.rideDeferred = true;
    delete estimate.rideRequested;
  } else if (choice === 'yes' || choice === 'no') {
    estimate.rideRequested = choice === 'yes';
    delete estimate.rideDeferred;
  }
}
