import { useEffect, useRef, useState } from 'react';
import type { AccountProfile, AccountLogin } from '../contracts/login';

export function useAccountContact(login: AccountLogin, onSignedIn: (profile: AccountProfile) => void) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'cancelled'>('idle');
  const active = useRef<AbortController | null>(null);
  useEffect(() => () => active.current?.abort(), []);

  async function signIn() {
    if (active.current) return;
    const task = new AbortController();
    active.current = task;
    setStatus('loading');
    try {
      const profile = await login(task.signal);
      if (task.signal.aborted) return;
      if (profile) onSignedIn(profile);
      else setStatus('cancelled');
    } catch {
      if (!task.signal.aborted) setStatus('error');
    } finally {
      if (active.current === task) active.current = null;
    }
  }
  return { status, signIn };
}
