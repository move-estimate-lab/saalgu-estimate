// A short paint-only cue. Repeated taps restart just this cue, never a panel animation.
const active = new WeakMap<Element, Animation>();

export function highlightUpdate(element: Element | null | undefined, kind: 'row' | 'value') {
  if (!element || typeof element.animate !== 'function') return;
  active.get(element)?.cancel();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const frames =
    kind === 'row'
      ? [{ backgroundColor: 'var(--peach)' }, { backgroundColor: 'var(--peach)', offset: 0.28 }, {}]
      : [{ color: 'var(--accent-label)' }, { color: 'var(--accent-label)', offset: 0.35 }, {}];
  const animation = element.animate(frames, { duration: 660, easing: 'ease-out' });
  active.set(element, animation);
  animation.onfinish = () => active.delete(element);
}
