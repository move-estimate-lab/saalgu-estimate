import type { WorkPosition } from '../model/editor';

type List = { list: HTMLElement; body: Element };

function capture({ list, body }: List, visited: boolean, lastChoice?: HTMLInputElement): WorkPosition | undefined {
  if (!body.clientHeight) return;
  const viewport = body.getBoundingClientRect();
  const rows = Array.from(list.querySelectorAll<HTMLElement>('.work-options'));
  // WebKit may not focus a tapped radio. Keep its choice separate from the
  // first readable row, which is only a scroll anchor, never a focus target.
  const focused = list.ownerDocument.activeElement;
  const choice = focused instanceof HTMLInputElement && list.contains(focused) ? focused : lastChoice;
  let visible = -1;
  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];
    const box = row.getBoundingClientRect();
    if (box.top >= viewport.bottom) break;
    const title = row.parentElement?.querySelector('h3');
    if (box.top < (title?.getBoundingClientRect().bottom ?? viewport.top) - 1) continue;
    if (visible < 0) visible = index;
    if (choice && row.contains(choice) && box.bottom <= viewport.bottom + 1) {
      return { row: index, inset: Math.round(box.top - viewport.top), visited, choice: choice.dataset.itemWork };
    }
  }
  if (visible < 0) return;
  return { row: visible, inset: Math.round(rows[visible].getBoundingClientRect().top - viewport.top), visited };
}

function restore({ list, body }: List, saved: WorkPosition) {
  const row = list.querySelectorAll<HTMLElement>('.work-options')[saved.row];
  if (!row || !Number.isInteger(saved.row) || !Number.isFinite(saved.inset)) return;
  const box = row.getBoundingClientRect();
  const title = row.parentElement?.querySelector('h3');
  const top = title?.offsetHeight ?? 0;
  // A different font size or orientation can put the old pixel position
  // under the sticky heading or the action bar.
  const inset = Math.max(top, Math.min(saved.inset, body.clientHeight - box.height));
  body.scrollTop += box.top - body.getBoundingClientRect().top - inset;
  if (!saved.choice) return;
  const control = Array.from(row.querySelectorAll<HTMLInputElement>('input[data-item-work]')).find(
    (input) => input.dataset.itemWork === saved.choice,
  );
  control?.focus({ preventScroll: true });
}

export const workPosition = { capture, restore };
