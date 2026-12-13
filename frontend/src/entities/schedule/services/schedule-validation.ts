import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../estimate/model/form';
import { moveDateError, recordMoveDate } from './update-move-date';
import { pickupError } from './storage';

export function captureScheduleDates(data: EstimateForm) {
  return { date: data.date || '', pickupDate: data.pickupDate || '', storage: hasStorage(data) };
}

type Dates = ReturnType<typeof captureScheduleDates>;
type ScheduleIssue = { field: 'date' | 'pickupDate'; message: string };

// A previous appointment stays readable and editable. Any changed day and any
// newly active storage interval must pass the same checks as a new itinerary.
export function scheduleIssue(data: EstimateForm, initial?: Dates): ScheduleIssue | null {
  const current = captureScheduleDates(data);
  const changedDay = !initial || current.date !== initial.date;
  const start = changedDay ? moveDateError(current.date) : '';
  if (start) return { field: 'date', message: start };

  if (
    current.storage &&
    (changedDay || !initial?.storage || current.pickupDate !== initial.pickupDate)
  ) {
    const end = pickupError(data);
    if (end) return { field: 'pickupDate', message: end };
  }
  return null;
}

export function confirmSchedule(data: EstimateForm, initial?: Dates) {
  const issue = scheduleIssue(data, initial);
  if (issue) return issue.message;
  if (!data.date && !data.period) recordMoveDate(data, '', true);
  return '';
}
