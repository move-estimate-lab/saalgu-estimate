import { refreshDialReceipt } from '../handoff';
import { dialTickets } from '../storage/dial-tickets';

export function watchDialExpiry(onChange: () => void) {
  dialTickets.initialize();
  let timer: ReturnType<typeof setTimeout>;
  function schedule() {
    clearTimeout(timer);
    const owner = dialTickets.current();
    if (owner?.receipt) {
      timer = setTimeout(() => dialTickets.update(owner, null), Math.max(0, owner.receipt.expires - Date.now()));
    }
  }
  schedule();
  dialTickets.subscribe(() => { schedule(); onChange(); });
  const sync = () => { void refreshDialReceipt().catch(() => { /* keep the revoke control available offline */ }); };
  window.addEventListener('pageshow', sync);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
  sync();
}
