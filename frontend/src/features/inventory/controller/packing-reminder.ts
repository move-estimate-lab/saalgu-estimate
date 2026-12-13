import { focusSelect } from '../../../shared/ui/select/focus';
import { flushSync } from 'react-dom';
import type { PackingDraft } from '../model/packing-draft';

// Answer buttons and the original save action share validation, history and commit handling.
export function awaitPackingAnswer(
  panel: HTMLElement,
  packingDraft: PackingDraft,
  field?: string,
  answer?: string,
) {
  if (!panel.querySelector('[data-panel-packing]')) return false;
  const opened = flushSync(() => packingDraft.advanceSave(field, answer));
  if (opened) panel.querySelector<HTMLElement>('[data-save-reminder] h3')?.focus({ preventScroll: true });
  return opened;
}

export function returnToItemPicker(panel: HTMLElement, packingDraft: PackingDraft) {
  flushSync(() => packingDraft.resumeEditing());
  const details = panel.querySelector<HTMLDetailsElement>('[data-panel-packing] details');
  if (details) details.open = false;
  focusItemPicker(panel);
}

export function focusItemPicker(container: ParentNode | null) {
  requestAnimationFrame(() => {
    const select = container?.querySelector<HTMLSelectElement>('.add-item select');
    if (!select?.isConnected) return;
    const control = focusSelect(select);
    control.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });
}

export function focusInventoryAnswer(
  panel: HTMLDialogElement,
  command: string,
  openField: (field: HTMLSelectElement) => void,
) {
  if (command === 'inventory') return focusItemPicker(panel);
  requestAnimationFrame(() => {
    if (!panel.open) return;
    if (command.startsWith('item')) {
      const field = panel.querySelector<HTMLSelectElement>('[data-appliance-index="' + command.slice(4) + '"]');
      if (field) {
        focusSelect(field).scrollIntoView({ block: 'center', behavior: 'instant' });
        openField(field);
      }
      return;
    }
    const details = panel.querySelector<HTMLDetailsElement>('[data-panel-packing] details');
    if (!details) return;
    details.open = true;
    const group = command === 'largeItems' ? 'largeItemStatus' : 'looseItemStatus';
    const section = details.querySelector<HTMLElement>('[data-packing-group="' + group + '"]');
    const field =
      section?.querySelector<HTMLInputElement>(
        command === 'looseBoxes' ? 'input[inputmode=numeric]' : 'input[type=radio]:checked',
      ) ?? section?.querySelector<HTMLInputElement>('input[type=radio]');
    field?.focus({ preventScroll: true });
    section?.scrollIntoView({ block: 'center', behavior: 'instant' });
  });
}

export function resumePackingList(panel: HTMLElement, packingDraft: PackingDraft) {
  flushSync(() => packingDraft.resumeEditing());
  panel.querySelector<HTMLButtonElement>('[data-inventory-action] button')?.focus({ preventScroll: true });
}
