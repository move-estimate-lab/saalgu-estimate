import { inventoryQuantity } from '../../../entities/inventory/model/quantity';
import { itemLabel } from '../../../entities/inventory/model/summary';
import type { InventoryItem } from '../../../entities/inventory/model/types';

export type AddedRows = { first: number; length: number };

// Quantity describes the whole resulting row, including a merge into an older row.
// A photo can append several items. A jump must name the row it actually reveals.
export function inventoryListSummary(items: InventoryItem[], added?: AddedRows, valid = true) {
  const total = valid ? inventoryQuantity(items) : null;
  const entries =
    added &&
    items.slice(added.first, added.first + added.length).map((item) => ({
      name: itemLabel(item),
      quantity: item.count + '개',
    }));
  const recent =
    added && entries?.length
      ? {
          first: added.first,
          entries,
          others: entries.length > 1 ? '외 ' + (entries.length - 1) + '종' : '',
          announcement: entries.map((entry) => entry.name + ' ' + entry.quantity).join(', '),
        }
      : undefined;
  return { total, recent };
}

export type InventoryListSummary = ReturnType<typeof inventoryListSummary>;
