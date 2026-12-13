import { previousReviewLists } from '@move-estimate-lab/quote-domain/intake';
import type { EstimateCheck } from '../../../entities/estimate/services/follow-up';

function subject(check: EstimateCheck) {
  return '@' + check.code + (check.stop ?? '');
}

function reviewId(check: EstimateCheck) {
  const suffix = check.itemIndex === undefined ? '' : '/' + check.itemIndex;
  return subject(check) + suffix;
}

// Older receipts saved the displayed text. Their compatibility keys remain
// usable for undo but new marks are independent of translations.
export function reviewMarkers(checks: EstimateCheck[], reviewed: string[], invalidLegacy: string[]) {
  const stale = new Set(invalidLegacy);
  const keys = new Set(reviewed);
  const labels = new Set(reviewed.filter((key) => !key.startsWith('@')));
  const ids = new Map<string, string>();
  const previousKeys = new Map<string, string>();
  for (const check of checks) {
    if (ids.has(check.label)) continue;
    const id = reviewId(check);
    ids.set(check.label, id);
    if (stale.has(subject(check))) labels.delete(check.label);
    if ('previousIndex' in check && check.previousIndex !== undefined) {
      const previous = previousReviewLists[check.code];
      if (previous) {
        const oldId = '@' + previous + '/' + check.previousIndex;
        if (stale.has('@' + previous)) labels.delete(check.label);
        if (keys.has(oldId)) {
          labels.add(check.label);
          previousKeys.set(id, oldId);
        }
      }
    }
    if (keys.has(id)) labels.add(check.label);
  }
  if (stale.has('@spec')) labels.delete('작성한 짐 목록과 메모에서 빠진 규격·작업');
  if (stale.has('@workCost')) {
    labels.delete('분리·설치 필요 여부와 가능 범위, 별도 비용');
    labels.delete('요청한 분해·설치의 가능 범위와 비용');
  }
  if (stale.has('@scope')) labels.delete('포장 범위');
  return {
    labels,
    subjects: Array.from(ids.keys()),
    marker(label: string) {
      const id = ids.get(label) ?? label;
      const checked = labels.has(label);
      return { id, checked, storedKey: checked && !keys.has(id) ? (previousKeys.get(id) ?? label) : id };
    },
  };
}
