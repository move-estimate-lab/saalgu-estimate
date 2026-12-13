import { useEffect, useSyncExternalStore } from 'react';
import { estimatedQuote } from '../model/local-estimate';
import { previewKey, previewQuery } from '../query/preview';

// Only the server-confirmed preview can enable the fixed-price action.
// The page owns fetching, so a second request must not be started by the button.
export function useBookingOffer(estimate: object) {
  const key = previewKey(estimate);
  const result = useSyncExternalStore(previewQuery.subscribe, () => previewQuery.read(key));
  return {
    amount: result?.status === 'ready' ? result.quote.fixedAmount : undefined,
    loading: !result && location.protocol !== 'file:',
  };
}

export function useEstimatePreview(estimate: object, enabled = true) {
  const key = previewKey(estimate);
  const result = useSyncExternalStore(previewQuery.subscribe, () => previewQuery.read(key));
  const offline = location.protocol === 'file:';
  useEffect(() => {
    if (enabled && !offline) void previewQuery.fetch(key).catch(() => {});
  }, [key, enabled, offline]);
  const status = offline ? 'offline' : (result?.status ?? 'pending');
  return {
    quote: result?.status === 'ready' ? result.quote : estimatedQuote(estimate),
    status,
    retry: () => {
      void previewQuery.fetch(key).catch(() => {});
    },
  };
}
