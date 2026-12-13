// The native field remains the form's source of truth. Both events bubble to its owner.
export function commitNativeOption(select: HTMLSelectElement, index: number, detailChanged = false) {
  if (!detailChanged && select.selectedIndex === index) return;
  select.selectedIndex = index;
  select.dispatchEvent(new Event('input', { bubbles: true }));
  select.dispatchEvent(new Event('change', { bubbles: true }));
}
