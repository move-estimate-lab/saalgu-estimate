import { kitchenPacking } from '../../plan/model/kitchen-packing';
import { truck, unknown, serviceLabel } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { storageTimeNote } from '../../schedule/model/requested-time';
import { pickupDateLabel } from '../../schedule/model/date-label';
import { storageSummary } from '../../schedule/services/storage';
export function reviewPlanDescription(data) {
  const storage = hasStorage(data);
  const plan = [
    data.size === truck ? '' : data.size === unknown ? '평수 미정' : data.size,
    serviceLabel(data),
  ]
    .filter(Boolean)
    .join(' · ');
  const extra = [];
  if (kitchenPacking.applies(data))
    extra.push(
      '주방 짐·옷 · ' +
        ({
          필요해요: '포장 요청',
          '필요 없어요': '직접 포장',
        }[kitchenPacking.read(data)] || '미정'),
    );
  const duration = storageSummary(data);
  const storageValue = storage ? duration || '보관 예정' : '선택 안 함';
  const pickup = pickupDateLabel(data);
  if (storage && (!data.storagePacking || data.storagePacking === '미정')) extra.push('포장 범위 미정');
  return {
    storage, plan, extra, storageValue, duration, pickup,
    departure: storageTimeNote(data, 'pickupTime'),
    arrival: storageTimeNote(data, 'deliveryTime'),
  };
}
