import type { ReviewContact } from '../model/review-contact';

// History, same-tab recovery and device drafts use the original compact shape.
// A damaged booking must never be restored as a generic consultation.
function read(value: unknown): ReviewContact {
  if (value === true) return { kind: 'consultation' };
  if (value && typeof value === 'object' && 'amount' in value) {
    const { amount } = value;
    if (typeof amount === 'number' && Number.isSafeInteger(amount) && amount > 0)
      return { kind: 'booking', amount };
  }
  return false;
}

function write(contact: ReviewContact) {
  if (!contact) return false;
  return contact.kind === 'booking' ? { amount: contact.amount } : true;
}

export const storedContactStep = { read, write };
