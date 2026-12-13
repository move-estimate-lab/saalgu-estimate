import { tariffText } from './tariff-text';
import {
  band,
  effectiveDistance,
  storageIncludesPacking,
  homeCarry,
  movingHelpCost,
  vehicleOnly,
  names,
  unknown,
} from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { inventoryBasis } from '../../inventory/model/summary';

export function compactPending(pending) {
  if (!pending.length) return '';
  return pending.slice(0, 2).join('·') + (pending.length > 2 ? ' 등' : '') + ' 미확정';
}

function priceScope(q, compact = false) {
  const pending = q.pendingCosts || [];
  if (!pending.length) return '입력 조건 기준';
  if (!compact) return pending.join('·') + ' 미확정';
  return compactPending(pending);
}

function additionalCharges(q) {
  return q.lines.filter((line, index) => (line.kind ? line.kind !== 'base' : index > 0) && line.high > 0);
}

function priceBasis(q) {
  if (q.pendingCosts?.includes('보관료')) return tariffText.storage.extra;
  const extras = additionalCharges(q);
  if (!extras.length) return priceScope(q, true);
  const last = extras.at(-1);
  return last.summary + ' ' + band(last) + ' 포함';
}

function dockBasis(data) {
  const distance = effectiveDistance(data);
  const range = distance ? '' : tariffText.distance.limit + ' · ';
  if (hasStorage(data) && data.storagePacking !== '일반이사')
    return storageIncludesPacking(data) ? '포장비 포함' : '포장비 별도';
  if (homeCarry(data)) return range + movingHelpCost(data).label;
  if (!vehicleOnly(data) && names.some((_, i) => data['way' + i] === '상담 후 결정'))
    return '미정 운반비 제외';
  if (data.size === unknown && data.inventory?.length) return inventoryBasis(data) + ' 기준';
  return distance ? '현재 예상 비용' : tariffText.distance.included;
}

export { priceScope, priceBasis, dockBasis };
