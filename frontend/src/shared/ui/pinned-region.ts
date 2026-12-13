// Within a scrolling region the pinned heading can cover a focused control.
// Controls in the heading itself use the regular page or dialog bounds.
export function pinnedHeading(target?: Element | null) {
  const region = target?.closest('[data-pinned-region]');
  const heading = region?.querySelector<HTMLElement>('[data-pinned-heading]');
  return target && heading && !heading.contains(target) ? heading : undefined;
}
