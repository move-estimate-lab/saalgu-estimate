import { submittedConditions as portable } from '../../../entities/estimate/adapter/submitted-conditions';

function localPlan(x) {
  return {
    ...portable(x),
    ...(x.calendarPeriodDraft ? {calendarPeriodDraft: x.calendarPeriodDraft} : {}),
    ...(x.period
      ? {
          period: x.period,
        }
      : {}),
  };
}

export function planSnapshot(data, price) {
  return { data: localPlan(data), price };
}

export { portable, localPlan };
