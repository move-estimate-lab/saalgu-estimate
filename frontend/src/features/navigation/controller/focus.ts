import { focusPoint } from '../../../shared/browser/focus';
import { readingOffset } from '../services/reading-offset';
import { navigationState } from '../model/interaction';
import { fullyInView, visibleBounds, reveal, cancelReveal } from '../../shell/controller/reading-position';

function returnSelector(
  el = navigationState.lastTrigger?.isConnected ? navigationState.lastTrigger : document.activeElement,
) {
  if (!(el instanceof HTMLElement) || !el.matches('#app button')) return '';
  if (el.matches('[data-act=sendChatStreet]')) return '#chatStreet';
  if (el.closest('.answer-history')) return '.answer-turn > details > summary';
  if (el.matches('.address-actions [data-act=call]')) return '.address-actions [data-act=call]';
  const scope = el.closest('[data-return-scope]')?.getAttribute('data-return-scope');
  const selector = ['answer', 'answerValue', 'act', 'tool', 'key', 'value']
    .filter((k) => el.dataset[k] !== undefined)
    .map(
      (k) => '[data-' + (k === 'answerValue' ? 'answer-value' : k) + '="' + CSS.escape(el.dataset[k] ?? '') + '"]',
    )
    .join('');
  return scope && selector ? '[data-return-scope="' + CSS.escape(scope) + '"] ' + selector : selector;
}

// Returning from the next page should show the previous answer with its question.
// Preserve the exact return position when closing a dialog or a temporary edit.
function restoreTransportChoice() {
  const choice = document.querySelector('#tail .quick-transport [aria-pressed=true]');
  if (!choice) return false;
  const question = choice.closest('.quick-transport');
  if (!question) return false;
  const height = choice.getBoundingClientRect().bottom - question.getBoundingClientRect().top;
  const bounds = visibleBounds();
  focusPoint(choice);
  if (height <= bounds.bottom - bounds.top)
    reveal(question, {
      preview: height,
    });
  else reveal(choice);
  return true;
}

// Hold the control at its reading position when a redraw changes content above it.
function restoreReadingPosition(element: Element | null, top: number, leading?: Element | null) {
  if (!element?.isConnected || !element.getClientRects().length) return;
  focusPoint(element);
  // focusin can queue a second reveal on WebKit. This return owns the scroll.
  cancelReveal();
  if (element.closest('.quote-dock:not(.flow-dock),header')) return;
  const rect = element.getBoundingClientRect();
  const leadingHeight = leading?.isConnected ? rect.top - leading.getBoundingClientRect().top : 0;
  const padded = visibleBounds();
  const height = leadingHeight + rect.height;
  let bounds = padded;
  if (leadingHeight > 0 && height > padded.bottom - padded.top) {
    bounds = visibleBounds({ padded: false });
    // Spend only the padding needed to fit the price and the whole row.
    const spare = Math.max(0, Math.floor((bounds.bottom - bounds.top - height) / 2));
    bounds.top += spare;
    bounds.bottom -= spare;
  }
  const delta = readingOffset(rect, top, bounds, leadingHeight);
  if (Math.abs(delta) > 1)
    window.scrollBy({
      top: delta,
      behavior: 'instant',
    });
}

const historyViewports = new WeakMap();

function questionViewport() {
  const history = document.querySelector<HTMLDetailsElement>('.answer-turn > details[open]');
  return (
    (history && historyViewports.get(history)) || {
      scroll: scrollY,
      captionOffset: visibleCaptionOffset(),
    }
  );
}

// Keep a visible caption aligned even when the editor is too short to scroll.
function visibleCaptionOffset() {
  const caption = document.querySelector('#app main > em');
  const bar = document.querySelector('#app .question-progress');
  if (!caption || caption.hasAttribute('data-progress-only') || !bar || !scrollY) return 0;
  return caption.getBoundingClientRect().top >= bar.getBoundingClientRect().bottom ? scrollY : 0;
}

// Read the space above the price bar before opening an editor. The keyboard
// may still be leaving when its result replaces the original trigger.
export function captureReturnGroup(selector?: string) {
  if (!selector) return;
  const trigger = document.querySelector('#app ' + selector);
  if (!trigger?.closest('[data-return-group]')) return;
  return {
    top: trigger.getBoundingClientRect().top,
    bounds: visibleBounds(),
    edges: visibleBounds({ padded: false }),
    width: innerWidth,
  };
}

function restoreTrigger(selector?: string, position?: ReturnType<typeof captureReturnGroup>) {
  if (!selector) return;
  const el = document.querySelector('#app ' + selector);
  if (!el || !el.getClientRects().length) return;
  focusPoint(el);
  const group = el.closest('[data-return-group]');
  if (group && (!position || position.width === innerWidth)) {
    // A smooth reveal can be cancelled by the IME. On dismissal keep the
    // original scroll, on save place the updated rows in this same frame.
    cancelReveal();
    if (!position) return;
    const row = el.getBoundingClientRect();
    const box = group.getBoundingClientRect();
    const { bounds, edges } = position;
    const target = box.height <= edges.bottom - edges.top ? box : row;
    const preferred = position.top - (row.top - target.top);
    // Preserve the tapped row when possible. Otherwise share the spare
    // space above and below, spending padding before dropping a row.
    const fits = preferred >= bounds.top && preferred + target.height <= bounds.bottom;
    const top = fits ? preferred : (bounds.top + bounds.bottom - target.height) / 2;
    const delta = readingOffset(target, top, edges);
    if (Math.abs(delta) > 1) window.scrollBy({ top: delta, behavior: 'instant' });
    return;
  }
  if (!fullyInView(el) && !el.closest<HTMLElement>('.quote-dock:not(.flow-dock),header')) reveal(el);
}

export {
  returnSelector,
  restoreTransportChoice,
  restoreReadingPosition,
  questionViewport,
  restoreTrigger,
  historyViewports,
};
