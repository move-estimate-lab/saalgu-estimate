import { tariffText } from '../../../entities/quote/model/tariff-text';
import { unknown, truck, effectiveDistance } from '@move-estimate-lab/quote-domain';
import { distanceCaption } from '../../../entities/quote/model/price-labels';
import { inventoryBasis } from '../../../entities/inventory/model/summary';

const roles = {
  포장이사: ['포장·운반·새집 정리', '귀중품과 당일 쓸 물건 챙기기'],
  반포장이사: ['짐 포장과 운반, 큰 가구 배치', '도착 후 상자 풀기와 정리'],
  일반이사: ['포장된 짐을 집에서 새집까지 운반', '출발 전 포장과 도착 후 정리'],
  '단순 운송': [
    '차량 운전, 고객과 함께 짐 싣고 내리기',
    '포장, 집과 차량 사이 운반, 기사님과 함께 싣고 내리기, 새집 정리',
  ],
  보관이사: ['창고에 보관한 뒤 새집으로 운반', '맡길 날과 찾을 날, 포장 범위 선택'],
};

function comparisonBasis(data, quote) {
  const size = data.size === unknown ? '' : data.size;
  const vehicle = quote.vehicle !== '미정' && quote.vehicle;
  const pending = data.size === truck && !data.inventory?.length && '짐 반영 전';
  const cargo = data.size === truck && data.inventory?.length ? inventoryBasis(data) : '';
  const distance = !effectiveDistance(data) && !data.distance ? tariffText.distance.included : distanceCaption(data);
  return [pending || cargo || size, vehicle, distance].filter(Boolean).join(' · ');
}

export { roles, comparisonBasis };

export function comparisonServiceLabel(data, type) {
  if (data.size === truck) {
    if (type === '단순 운송') return '용달 · 차량만';
    if (type === '일반이사') return '용달 · 집 안 운반';
  }
  return type;
}
