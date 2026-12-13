import { useEffect, useRef, useState } from 'react';
import { dialQuery } from '../query/dial';
import { handoffNotes } from '../services/handoff-notes';
import type { DialReceipt } from '../model/dial-ticket';

type Lookup =
  | { state: 'empty' | 'pending' | 'expired' | 'failed' | 'invalid' }
  | { state: 'visible'; receipt: DialReceipt; notes: ReturnType<typeof handoffNotes> };

export function useDialTicket(staffKey: string) {
  const [lookup, setLookup] = useState<Lookup>({ state: 'empty' });
  const generation = useRef(0);
  const receipt = lookup.state === 'visible' ? lookup.receipt : null;
  useEffect(() => {
    if (!receipt) return;
    const current = generation.current;
    let stopped = false;
    let timer: number;
    function hide(state: 'failed' | 'expired' | 'empty') {
      if (!stopped && current === generation.current) {
        stopped = true;
        setLookup({ state });
      }
    }
    const leave = () => hide('empty');
    const hideBackground = () => { if (document.hidden) leave(); };
    // A code may be reused. Check the specific version without fetching its contents again.
    const { code, id, expires } = receipt;
    async function check() {
      try {
        if (!await dialQuery.active({ key: staffKey, code, id })) return hide('expired');
        if (!stopped) timer = window.setTimeout(check, 2500);
      } catch {
        hide('failed');
      }
    }
    const expiry = window.setTimeout(() => hide('expired'), Math.max(0, expires - Date.now()));
    timer = window.setTimeout(check, 2500);
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', hideBackground);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.clearTimeout(expiry);
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('visibilitychange', hideBackground);
    };
  }, [staffKey, receipt]);

  async function search(value: string) {
    const code = value.replace(/\s/g, '');
    const current = ++generation.current;
    if (!/^\d{6}$/.test(code)) return setLookup({ state: 'invalid' });
    setLookup({ state: 'pending' });
    try {
      const ticket = await dialQuery.lookup({ key: staffKey, code });
      if (current !== generation.current) return;
      if (!ticket || ticket.receipt.expires <= Date.now()) return setLookup({ state: 'expired' });
      setLookup({
        state: 'visible',
        receipt: ticket.receipt,
        notes: handoffNotes(ticket.estimate, ticket.quote),
      });
    } catch {
      if (current === generation.current) setLookup({ state: 'failed' });
    }
  }

  function clear() {
    generation.current++;
    setLookup({ state: 'empty' });
  }
  return { lookup, search, clear };
}
