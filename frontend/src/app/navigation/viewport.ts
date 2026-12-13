import { pinnedHeading } from '../../shared/ui/pinned-region';
import { fullyInView, isSideDock, visibleBounds } from '../../features/shell/controller/reading-position';
import { observeContactKeyboard, revealInput } from './contact-focus';
import { revealDialogField } from '../../features/shell/controller/dialog-field';
import { scheduleStepHint } from './dock';
import { navigationState } from '../../features/navigation/model/interaction';
import { isChatArriving } from '../../features/navigation/controller/chat-position';
import { historyViewports, questionViewport } from '../../features/navigation/controller/focus';

// The header and quote bar change height with wrapping, zoom and safe-area insets.
function fitDock(dock) {
  if (!dock) return;
  const font = parseFloat(getComputedStyle(dock.querySelector('.dock-open, .dock-readonly') || dock).fontSize);
  dock.classList.toggle('wide-lines', dock.clientWidth < 15 * font);
  const height = window.visualViewport?.height || innerHeight;
  // A number and its unit selector are one answer. Keep the price and
  // next action on screen if they fit together above the keyboard.
  const field = document.querySelector('#app main [data-input-context] input');
  const context = field?.closest('[data-input-context]');
  const room = height - dock.offsetHeight - (document.querySelector<HTMLElement>('#app header')?.offsetHeight || 0);
  const fits = field && context && field.getBoundingClientRect().bottom - context.getBoundingClientRect().top <= room;
  // The return action lives in this dock while reading older answers.
  // Keep it reachable if there is still room for the prompt and a touch target.
  const canReturn = room >= 108 && document.querySelector('#chat-past');
  // A short price bar can still cover the phone field as the keyboard opens.
  // Let the bar scroll with the page until the contact fields fit together.
  const contactFields = dock.dataset.layout === 'contact' && document.querySelector<HTMLElement>('.contact-sheet .people');
  const inline = isSideDock(dock) || (contactFields && contactFields.offsetHeight > room) ||
    (dock.offsetHeight > height / 4 && !fits && !canReturn);
  dock.classList.toggle('flow-dock', inline);
  document.documentElement.style.setProperty('--bottom-bar', (inline ? 0 : dock.offsetHeight) + 'px');
}

function fitBars() {
  const header = document.querySelector<HTMLElement>('#app header');
  if (header) {
    const contact = header.querySelector('.top-tools .link');
    header.classList.toggle(
      'tall-header',
      !!contact && parseFloat(getComputedStyle(contact).fontSize) > 18,
    );
    document.documentElement.style.setProperty(
      '--top-bar',
      (header.classList.contains('tall-header') ? 0 : header.offsetHeight) + 'px',
    );
  }
  fitDock(document.querySelector('.quote-dock'));
  // Text enlargement can resize the bars without a viewport resize or a new focus event.
  const field = document.activeElement;
  // The first ResizeObserver delivery can see an auto-focused input
  // halfway through a reply. The turn already accounts for the dock.
  if (field?.matches('#app main :is(input,textarea,select)') && !isChatArriving(field)) {
    const rect = field.getBoundingClientRect();
    const bounds = visibleBounds();
    if (rect.top < bounds.top || rect.bottom > bounds.bottom) revealInput(field);
  }
  scheduleStepHint();
}

// Changing a bar's own wrapping can resize it. Apply the layout outside the observer delivery.
let barSize;

function observeBars() {
  scheduleStepHint();
  barSize.disconnect();
  const header = document.querySelector<HTMLElement>('#app header'),
    dock = document.querySelector('.quote-dock');
  if (header) barSize.observe(header);
  if (dock) barSize.observe(dock);
  else document.documentElement.style.setProperty('--bottom-bar', '0px');
}

let dialogFieldSize;

// Some mobile browsers resize only the visible area when the keyboard opens.
// Keep the action above that area without moving it during pinch zoom.
function syncViewport() {
  const view = window.visualViewport;
  if (!view) return;
  // A phone can pan the visual viewport as well as resize it. The part
  // above its top edge isn't space the panel can use for the heading.
  const top = view.scale === 1 ? Math.max(0, view.offsetTop) : 0;
  const inset = view.scale === 1 ? Math.max(0, innerHeight - view.height - top) : 0;
  const root = document.documentElement;
  root.style.setProperty('--viewport-inset', inset + 'px');
  root.style.setProperty('--viewport-top', top + 'px');
  const short = view.height <= 340;
  root.toggleAttribute('data-short-viewport', short);
  // A panning browser can report the full page height even with the IME open.
  const keyboard = (navigator as Navigator & { virtualKeyboard?: { overlaysContent: boolean } }).virtualKeyboard;
  root.toggleAttribute(
    'data-overlay-keyboard',
    !!keyboard?.overlaysContent && !short && view.scale === 1 &&
      matchMedia('(pointer: coarse) and (max-width: 679px) and (max-height: 640px)').matches,
  );
}

// Previous answers are an anchored disclosure. Only the list scrolls when
// the available space above the price bar is shorter than its contents.
function fitAnswerHistory() {
  const history = document.querySelector<HTMLDetailsElement>('.answer-turn > details[open]');
  if (!history) return;
  const anchor = history.parentElement.getBoundingClientRect();
  const bounds = visibleBounds();
  if (anchor.bottom <= bounds.top - 12) {
    history.open = false;
    return;
  }
  const room = Math.max(64, Math.floor(bounds.bottom - anchor.bottom - 6));
  history.style.setProperty('--history-room', room + 'px');
}

// Focus or scrolling inside the floating list can move the document on
// mobile. Return to the question as it was when the list was opened.

function dismissOutsideHistory(event) {
  const history = document.querySelector<HTMLDetailsElement>('.answer-turn > details[open]');
  if (!history || history.contains(event.target)) return;
  // Keep the backdrop under the finger until click so the tap cannot
  // activate a date or answer that was covered at pointerdown.
  if (event.target.matches('.history-dismiss')) {
    if (event.type !== 'click') return;
    event.stopPropagation();
    history.querySelector('summary').focus({
      preventScroll: true,
    });
  }
  history.open = false;
}

function observeNavigation() {
  barSize = new ResizeObserver(() => requestAnimationFrame(fitBars));
  dialogFieldSize = new ResizeObserver(() => revealDialogField(document.activeElement));
  document.addEventListener('focusout', () => dialogFieldSize.disconnect());
  document.addEventListener('focusin', (event) => {
    if (!(event.target instanceof Element)) return;
    const el = event.target;
    const dialog = el.closest<HTMLElement>('dialog[open]');
    const pinnedControl = el.matches(':is(button,summary,a[href]):focus-visible') && pinnedHeading(el);
    if (dialog && (pinnedControl || el.matches('input,textarea,select,[data-act=verify]'))) {
      dialogFieldSize.observe(dialog);
      const body = el.closest('.panel-body');
      if (body) dialogFieldSize.observe(body);
      dialogFieldSize.observe(el);
    }
    if (dialog || !el.matches('#app main :is(input,textarea,button,summary,select):not([data-chat-history]):focus-visible')) return;
    // WebKit restores focus on close even after a tap. Only move the page
    // for a genuinely obscured action, never to add breathing room to it.
    // WebKit can round a restored button and a fixed footer to opposite
    // sides of the same pixel. Do not scroll a full gutter for that sliver.
    if (isChatArriving(el) || (el.matches('button,summary') && fullyInView(el, { tolerance: 0.5 }))) return;
    revealInput(el);
  });
  // Remember the actual trigger even on touch browsers that don't focus buttons on tap.

  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLButtonElement>('#app button');
      if (button) navigationState.lastTrigger = button;
    },
    true,
  );

  window.visualViewport?.addEventListener(
    'resize',
    () => {
      syncViewport();
      fitDock(document.querySelector('.quote-dock'));
    },
    {
      passive: true,
    },
  );
  window.visualViewport?.addEventListener('scroll', syncViewport, {
    passive: true,
  });
  window.visualViewport?.addEventListener('resize', () => revealDialogField(document.activeElement), {
    passive: true,
  });
  syncViewport();
  observeContactKeyboard();
  window.addEventListener('scroll', scheduleStepHint, {
    passive: true,
  });
  window.addEventListener('resize', scheduleStepHint);
  window.visualViewport?.addEventListener('resize', scheduleStepHint);
  document.addEventListener(
    'click',
    (event) => {
      if (!(event.target instanceof Element)) return;
      const history = event.target.closest<HTMLElement>(
        '.answer-turn > details > summary',
      )?.parentElement;
      if (history instanceof HTMLDetailsElement && !history.open)
        historyViewports.set(history, questionViewport());
    },
    true,
  );
  document.addEventListener(
    'toggle',
    (event) => {
      if (!(event.target instanceof Element)) return;
      const history = event.target;
      if (!history.matches?.('.answer-turn > details[open]')) return;
      history.querySelector('.answer-history').scrollTop = 0;
      fitAnswerHistory();
    },
    true,
  );
  for (const type of ['resize', 'scroll']) {
    window.addEventListener(type, fitAnswerHistory, {
      passive: true,
    });
    window.visualViewport?.addEventListener(type, fitAnswerHistory, {
      passive: true,
    });
  }
  document.addEventListener('pointerdown', dismissOutsideHistory, true);
  document.addEventListener('click', dismissOutsideHistory, true);
  document.addEventListener('focusin', dismissOutsideHistory, true);
  document.addEventListener('keydown', (event) => {
    if (
      event.key !== 'Escape' ||
      event.defaultPrevented ||
      document.querySelector<HTMLElement>('dialog[open]')
    )
      return;
    const history = document.querySelector<HTMLDetailsElement>('.answer-turn > details[open]');
    if (!history) return;
    event.preventDefault();
    history.open = false;
    history.querySelector('summary').focus({
      preventScroll: true,
    });
  });
}

export { observeBars, observeNavigation };
