// Both the initial selection and each rendered day must obey the same interval.
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';

export function calendarDateWindow(plan, field, currentDay) {
  const pickup = field === 'pickupDate' || field === 'callPickupDate';
  return {
    min: pickup && plan.date > currentDay ? plan.date : currentDay,
    max: !pickup && hasStorage(plan) ? plan.pickupDate || '' : '',
    saved: (pickup ? plan.pickupDate : plan.date) || '',
  };
}
