import {
  cancelReveal,
  reduceMotion,
  scrollToReadingPosition,
  visibleBounds,
} from '../../shell/controller/reading-position';
import { panelTransition } from '../../../shared/panels/panel-transition';
import { enterChatExchange } from './answer-transition';

const arriving = new WeakSet<HTMLElement>();

export function isChatArriving(element: Element) {
  const turn = element.closest<HTMLElement>('[data-chat-question], [data-chat-review]');
  return !!turn && arriving.has(turn);
}

// The page is remounted on each answer. Measure the question before that
// happens, then let the navigation and focus handlers run before the first
// paint. A single movement owns the viewport even if both ask to align it.
export function prepareChatAdvance(root: HTMLElement, next?: string) {
  if (reduceMotion.matches) return;
  const current = root.querySelector<HTMLElement>('[data-chat-question]');
  if (!current || current.dataset.chatQuestion === next) return;
  const from = current.getBoundingClientRect().top;
  const fromPanel = panelTransition.dismissing;
  return () => {
    const turn = root.querySelector<HTMLElement>('[data-chat-question], [data-chat-review]');
    const live = turn?.closest<HTMLElement>('[data-chat-live]');
    if (!live || !turn) return;
    const reply =
      live.querySelector<HTMLElement>(':scope > ol > [data-chat-reply], [data-chat-route] li:last-child') ||
      root.querySelector<HTMLElement>('#chat-past > li:last-child');
    if (!reply) return;
    // The exit already revealed the page. Keep freshly exposed controls
    // stationary so a quick tap lands on the item the customer saw.
    if (fromPanel) return enterChatExchange({ turn, reply, fromPanel });
    arriving.add(turn);
    queueMicrotask(() => {
      if (!turn.isConnected || document.querySelector('dialog[open]')) return arriving.delete(turn);
      const { destination: top, visibleFrom } = chatPosition(turn, live);
      const aligned = reply.closest('[data-chat-route]')
        ? Math.max(scrollY, top - 48)
        : scrollY + reply.getBoundingClientRect().top - from;
      // Grouped addresses and long notes can change the height of the
      // transcript by several messages. Only follow the visible exchange.
      const origin = Math.round(Math.min(top, Math.max(visibleFrom, aligned)));
      enterChatExchange({ turn, reply, fromPanel });
      scrollToReadingPosition({ anchor: turn, top, origin, onSettled: () => arriving.delete(turn) });
    });
  };
}

// Show complete bubbles when possible. The company footer below the active
// question never influences which part of the conversation the user sees.
export function positionChatTurn(question: HTMLElement, travel?: { onSettled: () => void }) {
  const live = question.closest<HTMLElement>('[data-chat-live]');
  if (!live) return travel?.onSettled();
  if (!travel && arriving.has(question)) return;
  const { destination } = chatPosition(question, live);
  if (travel) return scrollToReadingPosition({ anchor: question, top: destination, onSettled: travel.onSettled });
  cancelReveal();
  window.scrollTo({ top: destination, behavior: 'instant' });
}

function chatPosition(question: HTMLElement, live: HTMLElement) {
  const { top, bottom } = visibleBounds({ padded: false });
  const rect = question.getBoundingClientRect();
  // A pair of stop replies is a single reading position. Do not anchor on
  // only the last address when the choices extend below a small viewport.
  const latest = live.querySelector(':scope > ol [data-chat-reply] > div');
  const start = live.getBoundingClientRect().top - top;
  const reply = latest ? latest.getBoundingClientRect().top - top - 12 : start;
  const fit = rect.bottom - bottom + 10;
  let delta = fit <= start || !latest ? start : fit <= reply ? reply : rect.top - top - 8;
  // Keep the preceding exchange within reach on a tall screen, but never
  // push the current prompt below the middle or cover a reply with the dock.
  const hint = live.querySelector('[data-chat-reply] [data-inline-help]');
  if (hint) {
    const startOfHelp = hint.getBoundingClientRect().top - top;
    if (fit <= startOfHelp && delta > startOfHelp) {
      const bubble = reply + 12;
      delta = fit <= bubble + 6 ? bubble : startOfHelp;
    }
  }
  const previous = latest && document.querySelector('#chat-past > li:last-child');
  if (previous) {
    const earlier = previous.getBoundingClientRect().top - top - 12;
    if (earlier >= fit && rect.top - earlier - top <= (bottom - top) * 0.48) delta = earlier;
  }
  const destination = Math.max(0, Math.round(scrollY + delta));
  // Keep a tappable choice clear of the price bar throughout its entrance.
  // For a long quote the price, rather than its last row, is the destination.
  const price = question.querySelector('#reviewPrice');
  const edge = price?.getBoundingClientRect().bottom ?? rect.bottom;
  const visibleFrom = Math.max(0, destination - innerHeight / 2, scrollY + edge - bottom + 4);
  return { destination, visibleFrom };
}
