// Layout controllers decide whether an obscured element should be revealed.
export function focusPoint(el?: Element | null) {
  if (!(el instanceof HTMLElement)) return;
  if (!el.matches('button,input,textarea,select,summary,a[href],iframe,[tabindex]')) el.tabIndex = -1;
  el.focus({
    preventScroll: true,
  });
}
