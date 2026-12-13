import { rowQuantity } from './row-quantity';
import { itemCatalog } from '@move-estimate-lab/quote-domain';
import { renderContent } from '../../../shared/ui/root';
import { catalogWorkFields } from '../ui/inventory-fields';
import type { InventoryItem } from '../../../entities/inventory/model/types';

function refreshWork(slot: Element, item: InventoryItem) {
  const region = slot.querySelector('[data-work-options]');
  if (region) renderContent(region, catalogWorkFields(item));
}

export function changeCatalogItem(control: HTMLInputElement | HTMLSelectElement, items: InventoryItem[]) {
  if (control instanceof HTMLSelectElement && control.matches('[data-appliance-index]')) {
    const index = Number(control.dataset.applianceIndex);
    const count = rowQuantity(control);
    if (count?.validity.valid) items[index].count = count.valueAsNumber;
    itemCatalog.choose(items[index], control.value, {
      sizeOnly: control.dataset.sizeOnly,
      sizeUnspecified: control.hasAttribute('data-size-unspecified'),
    });
    if (!items[index].sizeOnly) delete control.dataset.sizeOnly;
    control.toggleAttribute('data-spec-unknown', Boolean(items[index].specUnknown));
    const group = control.closest('.inventory-items');
    const slot = group?.querySelector('[data-work-slot="' + index + '"]');
    if (slot) refreshWork(slot, items[index]);
    return true;
  }
  return false;
}
