import { dateValid } from '@move-estimate-lab/quote-domain/estimate-record';
export { dateValid };
export { needsPickupTime, quoteDate as today } from '@move-estimate-lab/quote-domain/estimate-record';

export function pickupDayError(day) {
  return day && !dateValid(day) ? '짐을 받는 날은 오늘부터 선택할 수 있어요.' : '';
}

function missingDateStatus(data) {
  if (data.dateDeferred || data.period) return '미정';
  return data.later ? '확인 필요' : '미입력';
}

function pickupDateStatus(data) {
  if (data.pickupDeferred) return '미정';
  return data.time && data.pickupDeferred === undefined ? '확인 필요' : '미입력';
}

export { missingDateStatus, pickupDateStatus };
