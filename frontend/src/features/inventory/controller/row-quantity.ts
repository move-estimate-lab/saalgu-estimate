// An existing catalogue row owns its editable quantity even while its chooser is open.
export function rowQuantity(select: HTMLSelectElement) {
  return (
    select.closest('.item-row')?.querySelector<HTMLInputElement>('input[data-count-index]') ?? null
  );
}
