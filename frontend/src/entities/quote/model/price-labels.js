import { compactPending } from './price-basis';
import { tariffText } from './tariff-text';
import {
  homeCarry,
  movingHelpCost,
  vehicleOnly,
  effectiveDistance,
  distanceCharge,
  regionalEstimate,
  money,
  distanceBasis,
} from '@move-estimate-lab/quote-domain';

function planPriceScope(data) {
  if (homeCarry(data)) return movingHelpCost(data).label + ' · 설치비 별도';
  if (vehicleOnly(data)) return '차까지 직접 옮기고 함께 싣고 내려요.';
  if (data.type === '포장이사') {
    if (data.staff === '필요해요') return '주방·옷 포장과 새집 정리 포함';
    if (data.staff === '필요 없어요') return '새집 정리 포함 · 주방과 옷은 직접';
    return '새집 정리 포함 · 주방과 옷 포장비 제외';
  }
  return data.type === '반포장이사'
    ? '포장과 운반 포함 · 새집 정리는 직접'
    : '집 안까지 운반 · 포장과 정리는 직접';
}

export function estimateDistanceLabel(data) {
  const distance = effectiveDistance(data);
  return distance ? distanceBasis(distance) : '';
}

function distanceCaption(data) {
  const distance = effectiveDistance(data);
  if (!distance) return data.distance ? '주소 변경 · 거리 비용 제외' : tariffText.distance.excluded;
  const charge = distanceCharge(distance.km);
  if (regionalEstimate(distance)) {
    const basis = distance.source === 'straight' ? '직선' : '도로';
    return (
      basis +
      ' 약 ' +
      distance.km +
      'km · ' +
      (charge ? '+' + money(charge) : '추가금 없음') +
      ' (경로별 변동)'
    );
  }
  return distanceBasis(distance) + (charge ? ' · +' + money(charge) + ' 반영' : ' · 거리 추가금 없음');
}

function priceCaveat(q) {
  if (q.rangeOnly || q.fixedAmount) return '';
  const pending = (q.pendingCosts || []).filter((item) => !['거리', '실제 경로'].includes(item));
  return compactPending(pending);
}

function estimateHeading(data, compare = false) {
  if (compare) return '방식별 예상 비용';
  if (homeCarry(data)) return '예상 이사 비용 · ' + movingHelpCost(data).label;
  return '예상 이사 비용';
}

export { planPriceScope, distanceCaption, priceCaveat, estimateHeading };
