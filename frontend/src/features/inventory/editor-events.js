import { customerPhotoSession } from './customer-photos';
import { quantityFeedback } from './controller/quantity-feedback';
import { toolsDialog } from '../shell/workspace/tool-host';
import { changeCatalogItem } from './controller/catalog';
export function listenForEditorInputs({
  panelDraft,
  getPageEstimate,
  save,
  inventoryItems,
  refreshItemPrice,
  importPicture,
}) {
  for (const host of [document.querySelector('#app'), toolsDialog]) {
    host.addEventListener('input', (e) => {
      if (!e.target.closest('.inventory-main')) return;
      if (e.target.matches('[data-count-index]')) {
        const input = e.target;
        if (quantityFeedback.typing(input))
          inventoryItems()[Number(input.dataset.countIndex)].count = input.valueAsNumber;
        refreshItemPrice();
      }
      if (e.target.matches('[data-item-description]')) {
        const item = inventoryItems()[Number(e.target.dataset.itemDescription)];
        const description = e.target.value.trim();
        if (description) item.description = description;
        else delete item.description;
        refreshItemPrice();
      }
      if (e.target.matches('[data-cargo-draft]')) {
        if (host === toolsDialog) {
          panelDraft()?.editMemo(e.target.value);
        } else {
          getPageEstimate().cargo = e.target.value;
          save();
        }
      }
      e.stopPropagation();
    });
    host.addEventListener('change', (e) => {
      if (!e.target.closest('.inventory-main')) return;
      if (e.target.matches('[data-sync-items]')) panelDraft()?.setSync(e.target.checked);
      if (changeCatalogItem(e.target, inventoryItems())) refreshItemPrice();
      if (e.target.matches('[data-photo-input]')) importPicture(e.target.files[0]);
      e.stopPropagation();
    });
  }
  document.addEventListener('change', (e) => {
    if (e.target.hasAttribute('data-photo-consent')) {
      customerPhotoSession.attachPictures = e.target.checked;
      document
        .querySelectorAll('[data-photo-consent]')
        .forEach((el) => (el.checked = customerPhotoSession.attachPictures));
    }
  });
}
