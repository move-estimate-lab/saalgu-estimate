import { sessionContactValue } from './adapter/session-contact';
import { draftSlot } from './storage-slot';
export const draft = draftSlot.session;

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function readSession() {
  try {
    const snapshot = JSON.parse(sessionStorage.getItem(draft) || '{}');
    if (!isRecord(snapshot) || (snapshot.d != null && !isRecord(snapshot.d))) return {};
    if (!isRecord(snapshot.pages)) delete snapshot.pages;
    return snapshot;
  } catch {
    return {};
  }
}

export function writeSession(snapshot) {
  try {
    sessionStorage.setItem(draft, JSON.stringify(snapshot, sessionContactValue));
    return true;
  } catch {
    // The active form is still available if the browser blocks session storage.
    return false;
  }
}
