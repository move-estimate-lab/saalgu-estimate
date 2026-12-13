export function scrollArea(dialog: Element): Element {
  const areas = dialog.querySelectorAll('.panel-body');
  return (
    Array.from(areas).find((el) => ['auto', 'scroll'].includes(getComputedStyle(el).overflowY)) ||
    areas[0] ||
    dialog
  );
}
