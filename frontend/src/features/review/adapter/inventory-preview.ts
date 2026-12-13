import { inventoryQuantity } from '../../../entities/inventory/model/quantity';
import type { EstimateDocument } from '../../../entities/estimate/adapter/estimate-document';

// The list stays short enough to check dates and stops. Extra rows are available without opening the editor.
export function inventoryPreview(document: EstimateDocument) {
  const { cargo, packing, cargoNote } = document;
  const limit = cargo.length > 6 ? 4 : cargo.length;
  const remaining = cargo.slice(limit);
  return {
    // A single work note still fits with the item. Multiple notes and a
    // free-form memo need the full-width detail layout.
    single: cargo.length === 1 && cargo[0].notes.length <= 1 && !cargoNote,
    total: inventoryQuantity(cargo),
    items: cargo.slice(0, limit),
    remaining,
    remainingCount: inventoryQuantity(remaining),
    packing,
    memo: cargoNote,
  };
}
