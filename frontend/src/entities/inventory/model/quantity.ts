import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
// Restored estimates may contain the count as input text.
export function inventoryQuantity(items: readonly { count: number | string }[] = []): number {
  return items.reduce((total, item) => total + Number(item.count), 0);
}

const { minCount: min, maxCount: max } = estimateLimits.inventory;

export const itemQuantity = {
  min,
  max,
  issue: `${min}~${max}개`,
  step(current: string | number, delta: number) {
    const count = Number.parseInt(String(current), 10) || 0;
    return Math.min(max, Math.max(min, count + delta));
  },
};
