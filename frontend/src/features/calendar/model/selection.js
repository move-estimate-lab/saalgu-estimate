import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { calendarDateWindow } from '../services/date-window';
import { dateValid, today } from '../../../entities/schedule/model/dates';
const panelControllerState = {
  monthKey: '',
  minMonth: '',
  maxMonth: '',
  choosingMonth: false,
  field: '',
  calendarChoice: '',
  showDayRates: false,
  calendarPeriod: '',
};

export { panelControllerState };

// The storage start has one control for an exact date or a rough period.
// An explicit switch to the calendar uses '' and must stay on that tab.
export function calendarMode(data, trigger) {
  return trigger === 'moveDate' && hasStorage(data) && !data.date && data.period ? 'period' : trigger;
}

export function openCalendarSelection(data, mode) {
  const field = ['pickupDate', 'callDate', 'callPickupDate'].includes(mode) ? mode : '';
  const { min, max, saved } = calendarDateWindow(data, field, today());
  const date = dateValid(saved, min) && (!max || saved <= max) ? saved : '';
  const initial = date || (saved > max && dateValid(max, min) ? max : min);
  Object.assign(panelControllerState, {
    field, choosingMonth: false,
    showDayRates: mode === 'rates',
    calendarPeriod: data.period || data.calendarPeriodDraft || '',
    calendarChoice: date,
    minMonth: min.slice(0, 7),
    maxMonth: max.slice(0, 7),
    monthKey: initial.slice(0, 7),
  });
}

export function chooseCalendarMonth(month) {
  const { minMonth, maxMonth } = panelControllerState;
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return;
  const start = month < minMonth ? minMonth : month;
  panelControllerState.monthKey = maxMonth && maxMonth >= minMonth && start > maxMonth ? maxMonth : start;
  panelControllerState.choosingMonth = false;
}
