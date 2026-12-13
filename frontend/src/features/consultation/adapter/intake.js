import { submission } from './submission';
import { consentItems } from '../../../entities/contact/model/consents';

// The local receipt excludes photo bytes. Only the server payload carries consented attachments.
export function prepareIntake(draft, { call, pictures, attach, time, bookingAmount = undefined }) {
  const record = { ...submission({ ...draft, time }), time };
  record.verification = record.verification || 'none';
  record.demoVerified = !!record.demoVerified;
  record.consents = Object.fromEntries(
    consentItems.map(([key]) => [key, record.consents?.[key] === true]),
  );
  if (!call && bookingAmount) record.bookingAmount = bookingAmount;
  record.simulation = true;
  const photoConsent = attach && pictures.length > 0;
  Object.assign(record, {
    call,
    photoConsent,
  });
  return { record, payload: { ...record, photos: photoConsent ? pictures : [] } };
}
