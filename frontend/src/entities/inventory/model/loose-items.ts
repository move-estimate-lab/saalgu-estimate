import { looseLoad, type LooseBreakdown } from '@move-estimate-lab/quote-domain/estimate-record';
import type { InventoryTarget } from './types';

export const roomMeasures = [
  { key: 'wardrobe', name: '옷장', unit: '칸' },
  { key: 'shelves', name: '책장', unit: '단' },
  { key: 'kitchen', name: '주방 수납장', unit: '칸' },
  { key: 'bedding', name: '이불', unit: '채' },
  { key: 'drawers', name: '서랍', unit: '칸' },
] as const;
export function measuredRooms(detail?: LooseBreakdown) {
  return Boolean(detail && roomMeasures.some(({key}) => detail[key]));
}

// A person who gave shelving and drawer counts has answered. The volume
// conversion belongs to the consultant, not another question for the user.
export function looseFollowUp(estimate: InventoryTarget) {
  const detail=estimate.looseBreakdown;
  if (measuredRooms(detail)) return { code: 'volumeReview', label: '수납공간 기준 잔짐의 포장량과 비용' } as const;
  if (detail && detail.packed === undefined) return { code: 'packedCount', label: '이미 포장한 박스 수' } as const;
  if (detail && detail.toPack === undefined) return { code: 'plannedCount', label: '앞으로 포장할 잔짐' } as const;
  if (estimate.looseItemStatus==='있어요' && !estimate.looseBoxCount) return { code: 'boxCount', label: '잔짐의 대략적인 양' } as const;
  if (estimate.looseItemStatus==='나중에 확인') return { code: 'looseItems', label: '잔짐 유무' } as const;
}

export function breakdownLabel(detail?: LooseBreakdown) {
  if (!detail) return '';
  if (detail.packed === 0 && detail.toPack === 0) return '없어요';
  const labels = [];
  if (detail.packed !== undefined) labels.push('이미 포장 ' + detail.packed + '박스');
  if (detail.toPack !== undefined) labels.push('포장 예정 ' + detail.toPack + '박스');
  for (const { key, name, unit } of roomMeasures) {
    if (detail[key]) labels.push(name + ' ' + detail[key] + unit);
  }
  return labels.join(' · ');
}

export function recordBreakdown(estimate: InventoryTarget, detail: LooseBreakdown) {
  delete estimate.inventoryDeferred;
  delete estimate.looseBoxCount;
  if (!Object.keys(detail).length) {
    delete estimate.looseBreakdown;
    delete estimate.looseItemStatus;
    return;
  }
  const load = looseLoad(detail);
  estimate.looseBreakdown = { ...detail };
  estimate.looseItemStatus = load.status;
  if (load.count) estimate.looseBoxCount = load.count;
}
