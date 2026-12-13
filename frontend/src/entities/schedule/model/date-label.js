import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { pickupDateStatus } from './dates';

export function calendarTitle(data, field) {
  if (field === 'pickupDate' || field === 'callPickupDate') return '짐 받는 날';
  return data && hasStorage(data) ? '짐 맡기는 날' : '이사 일정';
}

export function dateLabel(value) {
  return value
    ? value
        .split('-')
        .map((n, i) => Number(n) + ['년', '월', '일'][i])
        .join(' ')
    : '날짜 선택';
}

export function pickupDateLabel(estimate) {
  if (!hasStorage(estimate)) return '';
  return estimate.pickupDate ? dateLabel(estimate.pickupDate) : pickupDateStatus(estimate);
}
