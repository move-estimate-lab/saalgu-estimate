import type { AccountProfile } from '../contracts/login';

// Hold the current session in memory. Contact and address forms decide which fields to use.
let profile: AccountProfile | null = null;
let version = 0;
const listeners = new Set<() => void>();
export const currentProfile = {
  read: () => profile,
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  set(value: AccountProfile | null) {
    version++;
    profile = value;
    listeners.forEach((listener) => listener());
  },
  async restore(read: (signal: AbortSignal) => Promise<AccountProfile | null>) {
    const expected = ++version;
    try {
      const value = await read(new AbortController().signal);
      if (expected === version) currentProfile.set(value);
    } catch {
      if (expected === version) currentProfile.set(null);
    }
  },
};
