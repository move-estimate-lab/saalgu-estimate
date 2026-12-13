export function readingOffset(
  rect: { top: number; height: number },
  previousTop: number,
  bounds: { top: number; bottom: number },
  leadingHeight = 0,
) {
  // If an already visible heading grew, keep it and the focused row together
  // when they fit. If the row alone fills the viewport, prioritise its start.
  const preferred = Math.max(previousTop, bounds.top + leadingHeight);
  const target = Math.max(bounds.top, Math.min(preferred, bounds.bottom - rect.height));
  return rect.top - target;
}
