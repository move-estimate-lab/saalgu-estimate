import { quoteChange } from '../services/estimate-summary';

// Use a single line for either the current basis or the most recent change.
// Full pricing stays available in the breakdown and on the review screen.
let previousQuote;

let priceNotice = '';

let noticeTimer;

function updatePriceNotice(quote) {
  const line = document.querySelector<HTMLElement>('.dock-basis');
  const change = quoteChange(previousQuote, quote);
  const amountChanged = previousQuote?.low !== quote?.low || previousQuote?.high !== quote?.high;
  // A hidden subtotal is not a price the user has seen. Show the basis
  // on first exposure, reserving a temporary delta for subsequent edits.
  previousQuote = line ? quote : undefined;
  if (change || amountChanged || !line) {
    clearTimeout(noticeTimer);
    priceNotice = line ? change : '';
    if (priceNotice)
      noticeTimer = setTimeout(() => {
        priceNotice = '';
        const current = document.querySelector<HTMLElement>('.dock-basis');
        if (current) current.textContent = current.dataset.basis;
      }, 4200);
  }
  if (line) line.textContent = priceNotice || line.dataset.basis || '';
}

export { updatePriceNotice };
