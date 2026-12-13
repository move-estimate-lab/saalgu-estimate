import { homeCarry, truck, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { needsHelperAnswer, planReady } from '../../../entities/plan/model/conditions';
import { services } from '../../../entities/plan/model/catalog';

export function planQuestion(
  data,
  { serviceOnly, editing, choosingCargo, choosingService, choosingHelp },
) {
  if (serviceOnly) return 'edit-scope';
  if (choosingCargo && data.size === truck) return 'inventory';
  if (!services[data.type] || choosingService)
    return editing && data.size === truck ? 'van-scope' : 'scope';
  if (homeCarry(data) && (choosingHelp || needsHelperAnswer(data))) return 'help';
  if (data.type === '포장이사' && !data.staff) return 'kitchen';
  return 'schedule';
}

export function scheduleOptions(data, { editing, vanSchedule, storageLabel }) {
  const unscheduled = !data.date && !data.dateDeferred && !data.later;
  const offerUndecided = unscheduled && !vehicleOnly(data);
  const inlineDate = offerUndecided && !hasStorage(data);
  let next = null;
  if (hasStorage(data) && unscheduled) next = { label: storageLabel, command: 'continueStorage' };
  else if (hasStorage(data) && planReady(data)) next = { label: storageLabel, command: 'next' };
  else if (!inlineDate && planReady(data))
    next = {
      label: editing ? '수정 저장하기' : vanSchedule ? '견적 확인하기' : '출발지 입력하기',
      command: 'next',
    };
  return { inlineDate, next };
}
