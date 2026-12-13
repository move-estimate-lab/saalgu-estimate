import { truck, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { needsPickupTime } from '../../../entities/schedule/model/dates';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { planQuestion, scheduleOptions } from '../services/question';

interface PlanContext {
  estimate: EstimateForm;
  question: ReturnType<typeof planQuestion>;
  serviceOnly: boolean;
  dateOnly: boolean;
  editing: boolean;
  vanSchedule: boolean;
  storageLabel: string;
}

export function planQuestionView(context: PlanContext) {
  const { estimate, question, serviceOnly, dateOnly, editing, vanSchedule, storageLabel } = context;
  const stored = hasStorage(estimate);
  const van = estimate.size === truck;
  const surface = editing ? ('editor' as const) : ('chat' as const);
  const schedule = scheduleOptions(estimate, { editing, vanSchedule, storageLabel });
  const dateReady = stored || estimate.date || estimate.dateDeferred || estimate.period || estimate.later;
  return {
    estimate,
    question,
    surface,
    serviceOnly,
    van,
    saveLabel: vehicleOnly(estimate)
      ? '단순 운송 저장'
      : estimate.type === '상담 후 결정'
        ? '상담 후 결정으로 저장'
        : '방식 저장하기',
    schedule: {
      ...schedule,
      stored,
      showKitchen: !stored && !dateOnly && (editing || question === 'kitchen'),
      showPickupTime: editing && (van || needsPickupTime(estimate)),
      saveLabel: dateOnly && dateReady ? (stored ? storageLabel : '일정 저장하기') : '',
    },
  };
}

export type PlanQuestionView = ReturnType<typeof planQuestionView>;
