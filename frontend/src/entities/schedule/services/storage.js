import { tariffText } from '../../quote/model/tariff-text';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { band, storageFee } from '@move-estimate-lab/quote-domain';
import { pickupDayError } from '../model/dates';

export function sameDayStorage(data) {
  return hasStorage(data) && Boolean(data.date) && data.date === data.pickupDate;
}

function storageSummary(data) {
  if (!hasStorage(data)) return '';
  if (data.date && data.pickupDate) {
    if (sameDayStorage(data)) return '보관 0박 · 보관소 경유로 운반 2회';
    return storageFee(data)?.label || '날짜 확인 필요';
  }
  return data.storagePeriod ? '예상 기간 · ' + data.storagePeriod : '';
}

function storageHint(data) {
  const issue = pickupError(data);
  if (issue) return issue;
  const fee = storageFee(data);
  if (fee) {
    if (sameDayStorage(data)) return storageSummary(data);
    const basis = fee.month ? ' (' + tariffText.storage.month + ')' : '';
    return fee.label + ' · ' + band(fee) + ' 포함' + basis;
  }
  return data.storagePeriod
    ? '보관료 미반영 · 예) 2주'
    : '보관료 · ' + tariffText.storage.nightly;
}

function pickupError(data, start = data.date) {
  if (!hasStorage(data) || !data.pickupDate) return '';
  const error = pickupDayError(data.pickupDate);
  if (error) return error;
  return start && start > data.pickupDate
    ? '받는 날은 맡기는 날과 같거나 늦어야 해요.'
    : '';
}

export { pickupError, storageHint, storageSummary };
