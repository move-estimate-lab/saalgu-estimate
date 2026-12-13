import { quoteConditions } from '@move-estimate-lab/quote-domain';
import { quoteDate } from '@move-estimate-lab/quote-domain/estimate-record';
import { previewQuote } from '../api/preview';
import { decodePreviewResponse } from '../adapter/preview';
import type { Preview } from '../contracts/preview';

type Result = { status: 'ready'; quote: Preview } | { status: 'error' };
const results = new Map<string, Result>();
const pending = new Map<string, Promise<Preview>>();
const listeners = new Set<() => void>();

export function previewKey(data: object): string {
  // A returned tab can cross midnight in Korea. Expired fixed prices must
  // not become today's preview. The day is a cache key, not a client tariff input.
  return JSON.stringify([quoteDate(), quoteConditions(data)]);
}

function publish(key: string, result?: Result) {
  results.delete(key);
  if (result) results.set(key, result);
  if (results.size > 96) results.delete(results.keys().next().value!);
  listeners.forEach((listener) => listener());
}

export const previewQuery = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  invalidate(key: string) {
    pending.delete(key);
    publish(key);
  },
  read(key: string) {
    return results.get(key);
  },
  fetch(key: string) {
    const result = results.get(key);
    if (result?.status === 'ready') return Promise.resolve(result.quote);
    const inFlight = pending.get(key);
    if (inFlight) return inFlight;

    const [, conditions] = JSON.parse(key);
    const request: Promise<Preview> = previewQuote(conditions)
      .then(decodePreviewResponse)
      .then((quote) => {
        if (pending.get(key) === request) publish(key, { status: 'ready', quote });
        return quote;
      })
      .catch((error) => {
        if (pending.get(key) === request) publish(key, { status: 'error' });
        throw error;
      })
      .finally(() => {
        if (pending.get(key) === request) pending.delete(key);
      });
    pending.set(key, request);
    if (result) publish(key);
    return request;
  },
};
