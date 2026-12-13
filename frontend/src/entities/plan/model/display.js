import { dateLabel, pickupDateLabel } from '../../schedule/model/date-label';
import { storageDay } from '../../schedule/model/requested-time';
import { tripRequestLines } from './van-trip';
import { kitchenPacking } from './kitchen-packing';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import {
  customerHelpers,
  homeCarry,
  serviceLabel,
  truck,
  unknown,
  vehicleOnly,
} from '@move-estimate-lab/quote-domain';
import { missingDateStatus } from '../../schedule/model/dates';
import { storageSummary } from '../../schedule/services/storage';

function helperSummary(data, i, showCostNotes = true) {
  const count = customerHelpers(data, i);
  return count ? '고객 측 운반 도움 ' + count + (homeCarry(data) || !showCostNotes ? '' : ' · 추가 인력비 미반영') : '';
}

function planSizeLabel(data) {
  if (data.size === truck && (homeCarry(data) || vehicleOnly(data) || data.type === '상담 후 결정')) return '';
  return data.size === unknown ? '평수 미정' : data.size;
}

export function planSummaryLabel(x) {
  return [planSizeLabel(x), serviceLabel(x), x.date ? dateLabel(x.date) : x.period]
    .filter(Boolean)
    .join(' · ');
}

function planDateSummary(data) {
  const storage = hasStorage(data);
  if (data.date) return storage ? '맡기는 날 · ' + data.date : data.date;
  if (data.period) return '희망 시기 · ' + data.period;
  if (storage) return '맡기는 날 · ' + missingDateStatus(data);
  return data.dateDeferred || data.later ? '날짜 ' + missingDateStatus(data) : '';
}

function planDetails(data) {
  return [
    planSizeLabel(data),
    serviceLabel(data),
    data.type && data.serviceSource === 'guide' ? '추천을 보고 선택' : '',
    ...tripRequestLines(data),
    storageDay(data, 'pickupTime', planDateSummary(data)),
    hasStorage(data) ? storageDay(data, 'deliveryTime', '받는 날 · ' + pickupDateLabel(data)) : '',
    storageSummary(data),
    kitchenPacking.applies(data)
      ? '주방 짐·옷 ' +
        ({
          필요해요: '선택한 포장 범위에 포함',
          '필요 없어요': '직접 포장',
          '상담 후 결정': '포장 미정',
        }[kitchenPacking.read(data)] || '포장 미입력')
      : '',
    hasStorage(data) && data.storagePacking ? '희망 포장 · ' + data.storagePacking : '',
  ].filter(Boolean);
}

export { dateLabel };
export { helperSummary, planDateSummary, planDetails, planSizeLabel };
