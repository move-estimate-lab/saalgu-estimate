import { pickupDayError } from '../model/dates';
import { dateValid, writeMoveDate, writePickupDate } from '@move-estimate-lab/quote-domain/estimate-record';

export function moveDateError(day) {
  return day && !dateValid(day) ? '오늘 또는 이후 날짜를 선택해 주세요.' : '';
}

// An exact day, a rough period and an explicit deferral are mutually exclusive answers.
export function recordMoveDate(data, day, deferred = false, period = '') {
  const error = moveDateError(day);
  if (error) return error;
  writeMoveDate(data, day, deferred, period);
  return '';
}

export function recordPickupDate(data, day, deferred = false) {
  const error = pickupDayError(day);
  if (error) return error;
  writePickupDate(data, day, deferred);
  return '';
}
