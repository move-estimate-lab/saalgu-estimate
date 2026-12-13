import { type RefObject, useLayoutEffect, useRef, useState } from 'react';
import type { WorkVisit } from '../model/editor';
import { workPosition } from '../controller/work-position';

type Options = { listRef: RefObject<HTMLDivElement | null>; enabled: boolean; visit?: WorkVisit };

function destinationOf(list: HTMLElement) {
  const section = list.querySelector('[data-work-stop="destination"]');
  const heading = section?.querySelector('h3');
  const lastRow = section?.lastElementChild;
  if (section && heading && lastRow) return { section, heading, lastRow };
}

// Align to a complete origin row when the destination is short. Jumping
// straight to its heading could spread a single appliance over a full panel.
function fitDestination(section: Element, body: Element) {
  const origin = section.previousElementSibling;
  const heading = origin?.querySelector('h3');
  const list = section.parentElement;
  if (!origin || !heading || !list || section.clientHeight >= body.clientHeight) return;
  const remaining = body.scrollHeight - body.clientHeight - body.scrollTop;
  if (remaining <= 0) return;
  const offset = heading.getBoundingClientRect().height + 4;
  const cutoff = body.getBoundingClientRect().top + remaining + offset;
  const rows = Array.from(origin.querySelectorAll('.work-options'));
  const partial = rows.find((row) => row.getBoundingClientRect().bottom > cutoff - 4);
  if (partial && partial.getBoundingClientRect().top >= cutoff - 1) return;
  const anchor = partial?.nextElementSibling;
  if (!anchor) {
    list.setAttribute('data-fill-panel', '');
    return;
  }
  const gap = anchor.getBoundingClientRect().top - cutoff;
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  // Reserve enough scroll travel for the clipped row. The actual offset
  // comes from the visible control bounds, including enlarged labels.
  list.dataset.workTail = gap <= 3 * rem ? 'short' : gap <= 6 * rem ? 'row' : 'wrapped';
  return { anchor, offset };
}

export function useWorkDestination({ listRef, enabled, visit }: Options) {
  const [seen, setSeen] = useState(false);
  const landing = useRef<ReturnType<typeof fitDestination>>(undefined);

  useLayoutEffect(() => {
    const list = listRef.current;
    const body = list?.closest('.panel-body');
    if (!list || !body) return;
    const destination = destinationOf(list);
    let resume = visit?.initial;
    let lastChoice: HTMLInputElement | undefined;
    let visited = resume?.visited === true;
    const check = () => {
      if (!enabled || visited || !destination) return;
      const viewport = body.getBoundingClientRect();
      if (!viewport.height) return;
      const visible =
        destination.lastRow.getBoundingClientRect().bottom <= viewport.bottom + 1 ||
        destination.heading.getBoundingClientRect().top <= viewport.top + 1;
      if (visible && body.scrollTop > 0) visited = true;
      setSeen(visible);
    };
    const measure = () => {
      if (!body.clientHeight) return; // The dialog mounts before showModal().
      if (destination && !list.hasAttribute('data-fill-panel') && !list.dataset.workTail)
        landing.current = fitDestination(destination.section, body);
      if (resume) {
        workPosition.restore({ list, body }, resume);
        resume = undefined;
        if (visited) setSeen(true);
      }
      check();
    };
    const reset = () => {
      landing.current = undefined;
      list.removeAttribute('data-fill-panel');
      delete list.dataset.workTail;
    };
    const pause = () => {
      if (!visit || resume || (!lastChoice && !body.scrollTop && !visited && !visit.initial)) return;
      const current = workPosition.capture({ list, body }, visited, lastChoice);
      if (current) visit.onPause(current);
    };
    const recordChoice = (event: Event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || !input.hasAttribute('data-item-work')) return;
      lastChoice = input;
      pause();
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    // The fit pass may resize the same section. Keep layout writes outside
    // ResizeObserver delivery, and coalesce font and viewport changes.
    let frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    observer.observe(body);
    if (destination) observer.observe(destination.section);
    body.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', reset);
    if (visit) {
      list.addEventListener('change', recordChoice);
      body.addEventListener('scrollend', pause);
      document.addEventListener('visibilitychange', visibility);
      window.addEventListener('pagehide', pause);
    }
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      body.removeEventListener('scroll', check);
      list.removeEventListener('change', recordChoice);
      body.removeEventListener('scrollend', pause);
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('resize', reset);
      reset();
    };
  }, [enabled, listRef, visit]);

  function reveal() {
    const list = listRef.current;
    const body = list?.closest('.panel-body');
    const heading = list && destinationOf(list)?.heading;
    if (!heading || !body) return;
    heading.focus({ preventScroll: true });
    const target = landing.current;
    const top = target
      ? target.anchor.getBoundingClientRect().top - target.offset
      : heading.getBoundingClientRect().top;
    body.scrollBy({
      top: top - body.getBoundingClientRect().top,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }

  return { showLink: enabled && !seen, reveal };
}
