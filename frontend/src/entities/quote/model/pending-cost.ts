import { tariffText } from './tariff-text';
import { itemWork } from '@move-estimate-lab/quote-domain';
import type { InventoryItem } from '../../inventory/model/types';
import type { Preview } from '../contracts/preview';

const labels: Record<string, string> = {
  거리: tariffText.distance.limit + ' 초과 거리',
  '실제 경로': '실제 운행 거리',
  날짜: '날짜 할증',
  짐: '짐 추가비',
  인력: '추가 인력',
  포장: '미정 포장비',
  운반: '운반 추가비',
  '별도 견적': '별도 견적 품목',
  '분해·설치': '분해·설치비',
  '추가 요청': '추가 요청 비용',
};

export function pendingCostLabel(category: string, inventory?: readonly InventoryItem[]) {
  if (category === '분해·설치' && inventory?.length) {
    const { label } = itemWork.labels(inventory, 'excluded');
    if (label) return label + '비';
  }
  return labels[category] ?? category;
}

type Rate = Extract<Preview, { rangeOnly: true }>['options'][number];

export function optionExclusions(option: Pick<Rate, 'carryExtra' | 'storageExtra'>): string {
  return [option.carryExtra && '미정인 운반 추가비 별도', option.storageExtra && '보관료 별도']
    .filter(Boolean)
    .join(' · ');
}

// Older snapshots only have the saved text. Do not reconstruct their cost breakdown.
export function pendingCostLabels(
  price: Pick<Preview, 'missing' | 'pendingCosts'>,
  inventory?: readonly InventoryItem[],
): string[] {
  return price.pendingCosts?.length
    ? price.pendingCosts.map((category) => pendingCostLabel(category, inventory))
    : (price.missing ?? []);
}
