import { normalizedServiceChoice } from './catalog';
import { hasStorage, readSelection, type ServiceRecord } from '@move-estimate-lab/quote-domain/selection';

function field(plan: ServiceRecord) {
  return hasStorage(plan) ? 'storageKitchen' : 'staff';
}

export const kitchenPacking = {
  field,
  summary(plan: ServiceRecord) {
    const selected = normalizedServiceChoice(plan[field(plan)]);
    if (selected === '필요해요') return '주방 짐·옷 포장 포함';
    if (selected === '필요 없어요') return '주방 짐·옷 직접 포장';
    if (selected === '상담 후 결정') return '주방 짐·옷 포장 미정';
  },
  applies: (plan: ServiceRecord) => readSelection(plan).packing === '포장이사',
  read: (plan: ServiceRecord) => normalizedServiceChoice(plan[field(plan)]),
  write(plan: ServiceRecord, value: string) {
    plan[field(plan)] = normalizedServiceChoice(value);
  },
};
