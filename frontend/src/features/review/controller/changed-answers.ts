import { highlightUpdate } from '../../../shared/ui/highlight-update';

// A page revision remounts the card. Keep only the previous displayed values,
// for one render, so opening a card or cancelling an edit never flashes it.
function reviewFields(host: ParentNode) {
  const card = host.querySelector('.review-sheet:not([data-readonly])');
  if (!card) return;
  const fields = new Map<string, HTMLElement>();
  const count = card.querySelector<HTMLElement>('#reviewQuestions [data-check-count]');
  if (count) fields.set('checks', count);
  const price = card.querySelector<HTMLElement>('#reviewPrice.quote-amount');
  if (price) fields.set('amount', price);
  for (const option of card.querySelectorAll<HTMLElement>('.review-rates .rate-choice')) {
    const { value, help, staff } = option.dataset;
    const amount = option.querySelector('strong');
    if (amount) fields.set(['rate', value, help, staff].join('/'), amount);
  }
  for (const row of card.querySelectorAll<HTMLElement>('.summary-row, .review-stop-address')) {
    const key = row.dataset.act || row.dataset.tool;
    if (key) fields.set(key, row);
  }
  return fields;
}

function cardPending(host: ParentNode) {
  return host.querySelector('.review-pricing[aria-busy=true], .review-pricing [data-retry-quote]');
}

function displayedAnswer(node: HTMLElement) {
  return (node.closest('[data-review-inventory]') || node).textContent;
}

export function rememberReviewFields(host: ParentNode) {
  const fields = reviewFields(host);
  if (!fields) return;
  const before = new Map(Array.from(fields, ([key, node]) => [key, displayedAnswer(node)]));
  return () => {
    const current = reviewFields(host);
    if (!current) return;
    for (const [key, node] of current) {
      if (!before.has(key) || before.get(key) === displayedAnswer(node)) continue;
      const price = key === 'amount' || key.startsWith('rate/');
      if (price && cardPending(host)) continue;
      highlightUpdate(node, price || key === 'checks' ? 'value' : 'row');
    }
  };
}
