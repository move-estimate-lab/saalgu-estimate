// A newly rendered native field may be upgraded to its accessible button
// in the next mutation delivery. Focus the control that will stay on screen.
export function focusSelect(field: HTMLSelectElement) {
  const host = field.closest<HTMLElement>('saalgu-select');
  const control = host?.shadowRoot?.querySelector('button') ?? field;
  control.focus({ preventScroll: true });
  return host ?? field;
}
