import { quoteDate } from '@move-estimate-lab/quote-domain/estimate-record';
import { quotePreviews } from '../../../entities/quote/preview';

export function initializeQuotePreview() {
  let visibleOn = quoteDate();
  const checkDay = () => {
    if (document.hidden || visibleOn === quoteDate()) return;
    visibleOn = quoteDate();
    quotePreviews.retry('page');
  };
  window.addEventListener('online', () => {
    if (quotePreviews.status('page') === 'failed') quotePreviews.retry('page');
  });
  window.addEventListener('pageshow', checkDay);
  window.addEventListener('focus', checkDay);
  document.addEventListener('visibilitychange', checkDay);
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const slot = event.target.closest<HTMLElement>('[data-retry-quote]')?.dataset.retryQuote;
    if (slot === 'page' || slot === 'call') quotePreviews.retry(slot);
  });
}
