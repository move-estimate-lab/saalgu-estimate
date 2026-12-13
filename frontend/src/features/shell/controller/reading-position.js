import { pinnedHeading } from '../../../shared/ui/pinned-region';
/** @type {MediaQueryList} */
let reduceMotion;
function introduce(el) {
  if (!el || reduceMotion.matches || !el.animate) return;
  // Keep the hit area stationary, including during rapid taps.
  const recap = el.matches('.answer-turn');
  const followsAnswer = !recap && !!document.querySelector('main > .answer-turn');
  el.animate(
    [
      {
        opacity: recap ? 0.72 : 0.48,
      },
      {
        opacity: 1,
      },
    ],
    {
      duration: recap ? 110 : 170,
      delay: followsAnswer ? 45 : 0,
      fill: 'backwards',
      easing: 'ease-out',
    },
  );
}
// A side-by-side price panel does not cover the page. Use its actual position
// so zoom and changing the viewport width follow the CSS without another breakpoint.
export function isSideDock(dock) {
  const main = dock && document.querySelector('#app main');
  return Boolean(main && dock.getBoundingClientRect().left >= main.getBoundingClientRect().right);
}

function visibleBounds({ padded = true, pinned = null } = {}) {
  const viewport = window.visualViewport;
  const offset = viewport?.offsetTop || 0;
  const dock = document.querySelector('.quote-dock:not(.flow-dock)');
  const headerBottom = Math.max(
    document.querySelector('#app header')?.getBoundingClientRect().bottom ?? 0,
    pinned?.getBoundingClientRect().bottom ?? 0,
  );
  return {
    top: padded
      ? Math.max(offset, headerBottom) + 12
      : Math.max(offset, headerBottom, document.querySelector('.question-progress')?.getBoundingClientRect().bottom || 0),
    bottom:
      Math.min(
        offset + (viewport?.height || innerHeight),
        dock && !isSideDock(dock) ? dock.getBoundingClientRect().top : Infinity,
      ) - (padded ? 18 : 0),
  };
}
// The visible price and the dock fallback must agree, including sub-pixel
// clipping under the header and progress indicator at small widths.
export function fullyInView(element, { tolerance = 0 } = {}) {
  if (!element) return false;
  const rect = element.getBoundingClientRect();
  const { top, bottom } = visibleBounds({ padded: false, pinned: pinnedHeading(element) });
  return rect.height > 0 && rect.top >= top - tolerance && rect.bottom <= bottom + tolerance;
}
let pendingReveal = 0;
let settleTravel;

function cancelReveal() {
  cancelAnimationFrame(pendingReveal);
  pendingReveal = 0;
  const settle = settleTravel;
  settleTravel = undefined;
  settle?.();
}

// Both a short reply and a deliberate jump share one interruptible scroll.
// A reply can reflow older exchanges. Its visual origin is the last prompt,
// not the previous document offset.
/** @param {{ anchor: HTMLElement, top: number, onSettled: () => void, origin?: number }} target */
export function scrollToReadingPosition({ anchor, top, onSettled, origin }) {
  cancelReveal();
  const reply = origin !== undefined;
  if (reply && !reduceMotion.matches) window.scrollTo({ top: origin, behavior: 'instant' });
  const start = scrollY;
  const distance = top - start;
  if (reduceMotion.matches || Math.abs(distance) < 3) {
    window.scrollTo({ top, behavior: 'instant' });
    return onSettled();
  }
  const span = Math.sqrt(Math.abs(distance));
  const duration = reply ? Math.min(205, 100 + span * 4.5) : Math.min(460, 160 + span * 6.5);
  const since = performance.now();
  let lastPosition = start;
  settleTravel = onSettled;
  function frame(now) {
    // Scrollbar drags, browser navigation and assistive scrolling can
    // move the viewport without a pointer, key or wheel event here.
    if (!anchor.isConnected || document.querySelector('dialog[open]') || Math.abs(scrollY - lastPosition) > 1)
      return cancelReveal();
    const time = reduceMotion.matches ? 1 : Math.max(0, Math.min(1, (now - since) / duration));
    // Settle new choices early. An ease-in peaking in the middle of a
    // short reply can slide a 44px control past the finger on the next tap.
    const eased = reply ? 1 - (1 - time) ** 3 : time * time * (3 - 2 * time);
    window.scrollTo({ top: Math.round(start + distance * eased), behavior: 'instant' });
    lastPosition = scrollY;
    if (time === 1) return cancelReveal();
    pendingReveal = requestAnimationFrame(frame);
  }
  pendingReveal = requestAnimationFrame(frame);
}

function reveal(el, { preview = Infinity, animate = false, following = 0, previous = null } = {}) {
  // A sheet owns its focused field, including nested address lookups and
  // staff editors mounted under main. Never pan the estimate behind it.
  if (!el || el.closest('dialog[open]')) return;
  cancelReveal();
  pendingReveal = requestAnimationFrame(() => {
    if (!el.isConnected || document.querySelector('dialog[open]')) return;
    const pinned = pinnedHeading(el);
    const rect = el.getBoundingClientRect();
    const start = previous?.isConnected ? previous.getBoundingClientRect().top : rect.top;
    let { top, bottom } = visibleBounds({ pinned });
    // Spend padding before clipping a short question or an alternative answer.
    if (previous?.matches('[data-input-context],[data-chat-question]') && rect.bottom - start > bottom - top) {
      const bounds = visibleBounds({ pinned, padded: false });
      const pad = Math.max(0, (bounds.bottom - bounds.top - (rect.bottom - start)) / 2);
      top = bounds.top + pad;
      bottom = bounds.bottom - pad;
    }
    const height = Math.min(rect.height + following, preview, Math.max(0, bottom - top));
    const overflow = rect.top + height - bottom;
    // Keep the preceding answer when it fits. Resolve both targets before
    // moving so a short screen never jumps up and immediately scrolls back.
    const delta = start < top ? Math.max(start - top, overflow) : Math.max(0, overflow);
    if (Math.abs(delta) > 2)
      window.scrollBy({
        top: delta,
        // A second Tab during a WebKit smooth scroll can leave focus behind
        // the pinned heading. Keep focus changes synchronous inside that region.
        behavior: reduceMotion.matches || (pinned && el.contains(document.activeElement)) ? 'instant' : 'smooth',
      });
    if (animate) introduce(el);
  });
}
// Keep the active field visible when the software keyboard changes the visual viewport.
// Do not recenter the entire form on each character or override a user's manual scroll.
export { reduceMotion, introduce, visibleBounds, cancelReveal, reveal };
export function initializeReadingPosition(revealInput) {
  reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // User input takes precedence over an in-flight jump or queued reveal.
  window.addEventListener('keydown', () => {
    if (settleTravel) cancelReveal();
  }, true);
  for (const type of ['touchmove', 'wheel', 'pointerdown']) {
    window.addEventListener(type, cancelReveal, {
      passive: true,
    });
  }
  window.visualViewport?.addEventListener(
    'resize',
    () => {
      const field = document.activeElement;
      if (field?.matches('#app input:not([type=checkbox]),#app textarea')) revealInput(field);
    },
    {
      passive: true,
    },
  );
}
