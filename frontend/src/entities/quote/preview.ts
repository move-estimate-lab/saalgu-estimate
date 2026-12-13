import { estimatedQuote } from './model/local-estimate';
import { previewKey, previewQuery } from './query/preview';
// One request per distinct, active set of conditions. Page, inventory and callback own separate drafts.

// Synchronous alternatives (calendar days and hypothetical methods) use the same tariff code.
function estimate(data: object) {
  return quotePreviews.read(data) || estimatedQuote(data);
}
export { quotePreviews, estimate };
const quotePreviews = (() => {
  const views = new Map();
  function cached(key: string) {
    const result = previewQuery.read(key);
    return result?.status === 'ready' ? result.quote : undefined;
  }
  function observe(slot: string, data: object, update: () => void) {
    const key = previewKey(data);
    const current = views.get(slot);
    if (current?.key === key) return cached(key) || current.quote;
    const entry = {
      key,
      update,
      quote: cached(key) || estimatedQuote(data),
      pending: false,
      failed: false,
    };
    views.set(slot, entry);
    if (cached(key)) return entry.quote;
    if (location.protocol === 'file:') {
      entry.failed = true;
      return entry.quote;
    }
    entry.pending = true;
    // Several inputs can change together before the next paint.
    queueMicrotask(async () => {
      if (views.get(slot) !== entry) return;
      try {
        entry.quote = await previewQuery.fetch(key);
      } catch {
        entry.failed = true;
      }
      entry.pending = false;
      if (views.get(slot) === entry) update();
    });
    return entry.quote;
  }
  function status(slot: string) {
    const view = views.get(slot);
    if (view?.pending) return 'pending';
    return view?.failed ? 'failed' : 'ready';
  }
  function retry(slot: string) {
    const entry = views.get(slot);
    if (entry) {
      previewQuery.invalidate(entry.key);
      views.delete(slot);
      entry.update();
    }
  }
  return {
    observe,
    retry,
    status,
    read: (data: object) => cached(previewKey(data)),
  };
})();
