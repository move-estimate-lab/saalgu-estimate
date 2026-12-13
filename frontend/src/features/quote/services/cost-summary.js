import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { inventoryBasis } from '../../../entities/inventory/model/summary';
import { needsInstallationCheck } from '../../../entities/inventory/model/handling';
import { distanceCaption } from '../../../entities/quote/model/price-labels';
import { pendingCostLabel } from '../../../entities/quote/model/pending-cost';
import { carryCostSummary } from '../../../entities/quote/model/charges';
import { packingPriceLabel } from '../../../entities/plan/services/packing-price';
import { planSizeLabel } from '../../../entities/plan/model/display';
import { pendingSurchargeLabel } from './comparison';
import { roles } from './rate-options';
import { storagePackingHint } from '../../../entities/plan/model/storage-packing';
import { effectiveDistance, serviceLabel, unknown } from '@move-estimate-lab/quote-domain';

export function pendingCostLines(data, quote) {
  const other = quote.pendingCosts.filter(key => key !== '운반').map(key => pendingCostLabel(key, data.inventory));
  const carry = carryCostSummary(data, quote).exclusion;
  return [other.join(' · '), carry].filter(Boolean);
}

export function costPanelSummary(data, q, estimate) {
  const scope =
    data.size === unknown
      ? data.inventory?.length
        ? inventoryBasis(data) + '만 반영'
        : '짐 규모 미정 · 전체 차량 기준'
      : q.rangeOnly
        ? '예상 비용'
        : q.pendingCosts.length
          ? '입력한 조건만 반영'
          : '예상 비용';
  const surcharges = pendingSurchargeLabel(q);
  const extra = q.pendingCosts?.includes('분해·설치')
    ? pendingCostLabel('분해·설치', data.inventory) + ' 별도'
    : needsInstallationCheck(data) ? '분리·설치비 별도' : '';
  const facts =
    hasStorage(data)
      ? '보관소 경유 · 운반 2회 · ' + storagePackingHint(data)
      : data.type === '포장이사'
        ? data.staff === '필요해요'
          ? ''
          : packingPriceLabel(data, estimate)
        : roles[data.type]
          ? '직접 할 일 · ' + roles[data.type][1]
          : '';
  const distance = effectiveDistance(data);
  return {
    title: [planSizeLabel(data), serviceLabel(data)].filter(Boolean).join(' · ') || '이사 방식 미정',
    basis: [scope, distanceCaption(data), extra].filter(Boolean).join(' · '),
    facts,
    inventory: data.inventory?.length ? inventoryBasis(data) : '짐 추가',
    unknownLoad: data.size === unknown && !data.inventory?.length,
    distance: distance ? distance.km + 'km' : '거리 입력',
    surcharges,
  };
}
