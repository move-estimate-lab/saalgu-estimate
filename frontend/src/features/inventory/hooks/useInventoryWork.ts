import { setItemWork, type WorkChoice } from '../../../entities/inventory/model/handling';
import type { InventoryItem } from '../../../entities/inventory/model/types';
import { workSelection } from '../../../entities/inventory/adapter/work-options';
import { useInventoryRows } from './useInventoryDraft';

export function useInventoryWork(items: InventoryItem[], onChange?: () => void) {
  const { draft } = useInventoryRows();
  function select(item: InventoryItem, choice: WorkChoice) {
    setItemWork(item, choice);
    if (onChange) onChange();
    else draft?.changed();
  }
  return { selection: workSelection(items), select };
}
