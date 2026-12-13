// Opening the contact step records what the customer chose. It does not
// authorize a booking for a new amount, or fall back to a consultation.
export type BookingRequest = { kind: 'booking'; amount: number };
export type ReviewContact = false | { kind: 'consultation' } | BookingRequest;

export function bookingMatches(contact: ReviewContact, confirmedAmount?: number) {
  return !contact || contact.kind !== 'booking' || contact.amount === confirmedAmount;
}

export function reviewSubmitLabel(contact: ReviewContact) {
  return contact && contact.kind === 'booking' ? '예약 신청하기' : '상담 신청하기';
}
