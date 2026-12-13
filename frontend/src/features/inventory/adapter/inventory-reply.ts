import type { EstimateForm } from '../../../entities/estimate/model/form';
import { inventoryBasis } from '../../../entities/inventory/model/summary';
import { asksHouseholdInventory, noLargeItems } from '../../../entities/inventory/model/packing-check';
import { truck } from '@move-estimate-lab/quote-domain';

export function inventoryReply(estimate: EstimateForm) {
  const hasItems = Boolean(estimate.inventory?.length);
  const finish = estimate.size === truck ? 'cargoDone' : 'finishPackingInventory';
  return {
    hasItems,
    open: hasItems ? '짐 추가·수정' : '짐 추가',
    preview: hasItems ? inventoryBasis(estimate) : '품목 선택 또는 사진으로 찾기',
    defer: finish,
    confirm: asksHouseholdInventory(estimate) ? 'confirmChatItems' : hasItems ? finish : undefined,
    label: hasItems ? '이렇게 옮길게요' : noLargeItems,
  };
}
