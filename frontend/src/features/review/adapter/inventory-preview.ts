import { inventoryQuantity } from '../../../entities/inventory/model/quantity';
import type { EstimateDocument } from '../../../entities/estimate/adapter/estimate-document';

// The list stays short enough to check dates and stops. Extra rows are available without opening the editor.
export function inventoryPreview(document: EstimateDocument) {
  const { cargo, packing, cargoNote } = document;
  const limit = cargo.length > 6 ? 4 : cargo.length;
  const remaining = cargo.slice(limit);
  return {
    single: cargo.length === 1 && !cargo[0].notes.length && !packing.length && !cargoNote,
    total: inventoryQuantity(cargo),
    items: cargo.slice(0, limit),
    remaining,
    remainingCount: inventoryQuantity(remaining),
    packing,
    memo: cargoNote,
  };
}
