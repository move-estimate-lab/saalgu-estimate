import { createIdentifier } from '../../../shared/browser/identifier';
import type { DialReceipt } from '../model/dial-ticket';

const key = 'saalgu.dial-owner.v2';
type Owner = { secret: string; receipt: DialReceipt | null };
const listeners = new Set<() => void>();
let owner: Owner | null = null;

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    return typeof saved?.secret === 'string' && saved.secret.length >= 32 ? saved as Owner : null;
  } catch {
    return null;
  }
}

function publish(next: Owner | null) {
  owner = next;
  for (const notify of listeners) notify();
}

function persist(next: Owner | null) {
  if (next) localStorage.setItem(key, JSON.stringify(next));
  else localStorage.removeItem(key);
  publish(next);
}

export const dialTickets = {
  initialize() {
    // Old one-browser demos may have a readable copy of the entire phone conversation.
    try {
      sessionStorage.removeItem('saalgu.activeDial');
      for (let i = localStorage.length - 1; i >= 0; --i) {
        const old = localStorage.key(i);
        if (old?.startsWith('saalgu.dial.')) localStorage.removeItem(old);
      }
    } catch { /* private browsing may disallow storage */ }
    publish(load());
    window.addEventListener('storage', event => {
      if (event.key === null || event.key === key) publish(load());
    });
  },
  subscribe(notify: () => void) {
    listeners.add(notify);
    return () => { listeners.delete(notify); };
  },
  current: () => owner,
  reserve() {
    // Save the revocation credential before sending anything. A lost response
    // can be recovered on reload without resending the customer's answers.
    if (!owner) {
      const fresh = { secret: createIdentifier(), receipt: null };
      localStorage.setItem(key, JSON.stringify(fresh));
      owner = fresh;
    }
    return owner!;
  },
  update(previous: Owner, receipt: DialReceipt | null) {
    if (owner !== previous) return;
    const next = receipt && { secret: previous.secret, receipt };
    try { persist(next); } catch { publish(next); }
  },
};
