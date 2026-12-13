import { useSyncExternalStore } from 'react';
import { dialTickets } from '../storage/dial-tickets';

// Only expose the public receipt. The revocation secret remains in storage.
export function useActiveDial() {
  return useSyncExternalStore(dialTickets.subscribe, dialTickets.current, () => null)?.receipt;
}
