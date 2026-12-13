import type { EstimateForm } from '../../../entities/estimate/model/form';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { today } from '../../../entities/schedule/model/dates';
import { recordMoveDate, recordPickupDate } from '../../../entities/schedule/services/update-move-date';
import { storageHint } from '../../../entities/schedule/services/storage';
import { type TripTime, storageAppointment, tripText } from '../../../entities/schedule/model/requested-time';
import { offersPickup, setRideChoice, type RideChoice } from '../../../entities/plan/model/van-trip';
import { usePlanChoice } from './usePlanChoice';

export function useScheduleEditor(estimate: EstimateForm, onChange: () => void) {
  const choose = usePlanChoice();
  const start = (date: string) => {
    recordMoveDate(estimate, date, !date);
    onChange();
  };
  return {
    timing: {
      storage: hasStorage(estimate),
      sameDay: choose({ kind: 'storage', enabled: false }),
      store: choose({ kind: 'storage', enabled: true }),
      defer: () => start(''),
    },
    storage: {
      departure: storageAppointment(estimate, 'pickupTime'),
      arrival: storageAppointment(estimate, 'deliveryTime'),
      today: () => start(today()),
      summary: estimate.date && estimate.pickupDate ? storageHint(estimate) : '',
      deferPickup() {
        recordPickupDate(estimate, '', true);
        onChange();
      },
      duration(value: string) {
        tripText.write(estimate, 'storagePeriod', value);
        onChange();
      },
    },
    trip: {
      visible: offersPickup(estimate),
      setTime: (field: TripTime, value: string) => tripText.write(estimate, field, value),
      setRide: (choice: RideChoice) => setRideChoice(estimate, choice),
    },
  };
}
