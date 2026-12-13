import { createElement } from 'react';
import { InventoryIndex } from '../ui/InventoryIndex';
import { inventoryListSummary, type AddedRows } from '../adapter/list-summary';
import { highlightUpdate } from '../../../shared/ui/highlight-update';
import { quantityFeedback } from './quantity-feedback';
import type { PhotoSession } from '../photo-session';
import { analyzeInventoryPhoto } from '../analyze-photo';
import { itemRows } from '../ui/inventory';
import type { InventoryDraft } from '../model/editor';
import { addManualItem, addChosenItem, draftQuantity, inventoryLimitMessage } from '../model/items';
import type { InventorySelection } from '../model/types';
import type { InventoryItem } from '../../../entities/inventory/model/types';
import { toolsDialog } from '../../shell/workspace/tool-host';
import { panelLayout } from '../../shell/panel-layout';
import { renderContent } from '../../../shared/ui/root';
import { focusPoint } from '../../../shared/browser/focus';

import { renderPhotoControls } from './photo-controls';

interface EditingSurface {
  root(): HTMLElement | null;
  items(): InventoryItem[];
  draft(): InventoryDraft | undefined;
  photos(): PhotoSession;
}

export function createInventoryEditor({
  surface,
  onPageEdit,
  refreshInlineEditor,
  pickItem,
}: {
  surface: EditingSurface;
  onPageEdit(): void;
  refreshInlineEditor(): void;
  pickItem(
    button: HTMLElement,
    name: string,
    select: (answer?: InventorySelection, count?: number) => void,
  ): void;
}) {
  const { root: inventoryRoot, items: inventoryItems, photos: photoSession } = surface;
  function inventoryScroll() {
    return inventoryRoot() === toolsDialog
      ? panelLayout.scrollArea(toolsDialog)
      : document.scrollingElement;
  }
  function refreshPhotoControls() {
    renderPhotoControls(inventoryRoot(), photoSession(), surface.draft()?.changed ?? refreshInlineEditor);
  }
  function revealInventoryField(field, last = field) {
    focusPoint(field);
    if (!toolsDialog.contains(field))
      return field.scrollIntoView({
        block: 'center',
      });
    const header = toolsDialog.querySelector<HTMLElement>('.inventory-heading') || toolsDialog.querySelector<HTMLElement>('.tool-head');
    const top = header.getBoundingClientRect().bottom + 8;
    const footer = toolsDialog.querySelector<HTMLElement>('.inventory-total');
    const bottom =
      Math.min(toolsDialog.getBoundingClientRect().bottom, footer.getBoundingClientRect().top) - 8;
    const start = field.getBoundingClientRect().top;
    panelLayout.scrollArea(toolsDialog).scrollTop += Math.min(
      start - top,
      Math.max(0, last.getBoundingClientRect().bottom - bottom),
    );
  }
  function refreshItemPrice(added?: AddedRows) {
    const root = inventoryRoot();
    const items = inventoryItems();
    const issue = root.querySelector<HTMLElement>('[data-list-limit]');
    if (issue) issue.textContent = '';
    const invalid = root.querySelector<HTMLInputElement>('[data-count-index]:invalid');
    if (root === toolsDialog) {
      surface.draft()?.rowsChanged(!invalid);
    }
    if (root !== toolsDialog) {
      onPageEdit();
    }
    const summary = root.querySelector<HTMLElement>('[data-inventory-index]');
    if (summary) renderContent(summary, createElement(InventoryIndex, {
      summary: inventoryListSummary(items, added, !invalid),
    }));
    for (const button of root.querySelectorAll<HTMLElement>('[data-item-icon]')) {
      const name = button.dataset.itemIcon;
      const count = draftQuantity(items, name);
      if (count) button.dataset.count = String(count);
      else delete button.dataset.count;
      button.dataset.selected = String(Boolean(count));
      const badge = button.querySelector('[data-tile-count]');
      if (badge) badge.textContent = count ? String(count) : '';
      button.setAttribute('aria-label', name + ' 상세 선택' + (count ? ', 현재 ' + count + '개' : ''));
    }
  }
  function drawItems() {
    const list = inventoryRoot().querySelector<HTMLElement>('.inventory-items');
    renderContent(list, itemRows(inventoryItems()));
  }
  // Appending or merging a quantity must not replace the control under the finger.
  function updateDraftRow(index: number, added?: AddedRows) {
    const list = inventoryRoot().querySelector('.inventory-items');
    const count = list.querySelector<HTMLInputElement>('[data-count-index="' + index + '"]');
    if (count) {
      count.value = String(inventoryItems()[index].count);
      quantityFeedback.typing(count);
    } else drawItems();
    const field = count || list.querySelector<HTMLInputElement>('[data-count-index="' + index + '"]');
    highlightUpdate(field?.closest('.item-row'), 'row');
    refreshItemPrice(added);
  }
  function refreshItemRows() {
    drawItems();
    refreshItemPrice();
  }
  function importPicture(file) {
    const root = inventoryRoot();
    if (!root) return;
    const items = inventoryItems();
    return analyzeInventoryPhoto(photoSession(), file, items, {
      isCurrent: () => root.isConnected && root === inventoryRoot() && items === inventoryItems(),
      onStart() {
        root.querySelector<HTMLDetailsElement>('.photo-access').open = true;
        refreshPhotoControls();
      },
      onItemsAdded(start) {
        const memo = root.querySelector<HTMLElement>('[data-cargo-draft]:focus');
        const top = memo?.getBoundingClientRect().top;
        drawItems();
        for (const row of Array.from(root.querySelectorAll('.item-row')).slice(start))
          highlightUpdate(row, 'row');
        refreshItemPrice({ first: start, length: items.length - start });
        if (memo) {
          inventoryScroll().scrollTop += memo.getBoundingClientRect().top - top;
          revealInventoryField(memo);
        }
      },
      onFinish: refreshPhotoControls,
    });
  }
  function validCounts(removing = null) {
    const invalid = [
      ...(inventoryRoot()?.querySelectorAll<HTMLInputElement>('[data-count-index]:invalid') || []),
    ].find((input) => input.dataset.countIndex !== removing);
    if (!invalid) return true;
    quantityFeedback.confirm(invalid);
    revealInventoryField(invalid);
    return false;
  }

  function addItem(family: string, answer?: InventorySelection, count = 1, customName?: string) {
    const items = inventoryItems();
    const index = answer
      ? addChosenItem(items, family, answer, count)
      : addManualItem(items, family, count, customName);
    if (index === null) {
      const issue = inventoryRoot()?.querySelector<HTMLElement>('[data-list-limit]');
      if (issue) issue.textContent = inventoryLimitMessage;
      return;
    }
    updateDraftRow(index, { first: index, length: 1 });
  }
  function listenForInventoryChanges() {
    document.addEventListener('cargo-picked', (event) => {
      if (!(event instanceof CustomEvent)) return;
      const { family, answer, count, customName } = event.detail;
      addItem(family, answer, count, customName);
    });
    document.addEventListener('click', (event) => {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>('[data-item-icon]');
      if (!button) return;
      const name = button.dataset.itemIcon;
      if (!validCounts()) return;
      pickItem(button, name, (answer, count = 1) => {
        addItem(name, answer, count);
      });
    });
  }

  return {
    inventoryRoot,
    inventoryItems,
    photoSession,
    refreshPhotoControls,
    updateDraftRow,
    refreshItemRows,
    refreshItemPrice,
    validCounts,
    importPicture,
    listenForInventoryChanges,
  };
}
