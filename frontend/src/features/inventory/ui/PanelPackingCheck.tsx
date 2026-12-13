import { useSyncExternalStore } from 'react';
import { isHouseholdPacking } from '../../../entities/inventory/model/packing-check';
import { useInventoryDraft } from '../hooks/useInventoryDraft';
import { PackingCheck } from './PackingCheck';

export function PanelPackingCheck() {
  const { packing: packingDraft } = useInventoryDraft();
  const estimate = useSyncExternalStore(packingDraft.subscribe, packingDraft.read);
  if (!isHouseholdPacking(estimate)) return null;
  return (
    <div data-panel-packing="">
      <PackingCheck
        estimate={estimate}
        onSelect={packingDraft.answer}
        onBoxCount={packingDraft.setBoxCount}
        onBreakdown={packingDraft.setBreakdown}
      />
    </div>
  );
}
