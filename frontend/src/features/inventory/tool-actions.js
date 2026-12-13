import { itemQuantity } from '../../entities/inventory/model/quantity';
import { cancelPhotoAnalysis } from './photo-session';
import { focusSelect } from '../../shared/ui/select/focus';
import { focusPoint } from '../../shared/browser/focus';

export function createInventoryToolActions({ editor, confirmItems, openInventory }) {
  const {
    inventoryItems,
    photoSession,
    inventoryRoot,
    updateDraftRow,
    refreshItemRows,
    refreshPhotoControls,
    importPicture,
  } = editor;
  function changeInventoryQuantity({ action, value, button }) {
    const items = inventoryItems();
    const item = items[+value];
    const invalid = inventoryRoot().querySelector('[data-count-index="' + value + '"]:invalid');
    if (action !== 'deleteItem' && (invalid || action === 'plus' || Number(item.count) > itemQuantity.min)) {
      item.count = itemQuantity.step(invalid ? invalid.value : item.count, action === 'plus' ? 1 : -1);
      updateDraftRow(+value);
      focusPoint(button);
      return;
    }
    items.splice(+value, 1);
    refreshItemRows();
    // Pressing Enter again must not remove the next item.
    const row = inventoryRoot().querySelectorAll('.item-row')[Math.min(+value, items.length - 1)];
    if (row) focusPoint(row);
    else {
      const picker = inventoryRoot().querySelector('.add-item select');
      if (picker) focusSelect(picker);
    }
    return;
  }
  const inventoryToolActions = {
    cancelPhoto({ button }) {
      cancelPhotoAnalysis(photoSession());
      photoSession().photoMessage = '';
      refreshPhotoControls();
      focusPoint(
        inventoryRoot()?.querySelector('[data-tool=confirmItems]') || document.querySelector('.cargo-advance button, .dock-step [data-act=cargoDone], .dock-step [data-act=confirmChatItems]'),
      );
      return;
    },
    retryPhoto() {
      return importPicture(photoSession().retryFile);
    },
    refineCompare({ value }) {
      return openInventory('', value);
    },
    guideItems({ value }) {
      return openInventory(value);
    },
    removePhoto({ value }) {
      photoSession().pictures.splice(+value, 1);
      photoSession().attachPictures = false;
      if (!photoSession().workingPhoto) photoSession().photoMessage = '';
      refreshPhotoControls();
      return;
    },
    plus: changeInventoryQuantity,
    minus: changeInventoryQuantity,
    deleteItem: changeInventoryQuantity,
    confirmItems,
  };
  return inventoryToolActions;
}
