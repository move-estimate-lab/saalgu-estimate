import { isKnownService, dayRate } from '@move-estimate-lab/quote-domain';
import { calendarDateWindow } from './date-window';
import { pickupError } from '../../../entities/schedule/services/storage';
const dateKey = (y, m, n) => [y, String(m + 1).padStart(2, '0'), String(n).padStart(2, '0')].join('-');
function cheaperNearby(data, selected, estimate, currentDay) {
  if (!selected || !isKnownService(data.type)) return null;
  const current = estimate({
    ...data,
    date: selected,
  }).low;
  const alternatives = [];
  for (let offset = -3; offset <= 3; offset++) {
    if (!offset) continue;
    const date = new Date(Date.parse(selected) + offset * 86400000).toISOString().slice(0, 10);
    if (date < currentDay || pickupError(data, date)) continue;
    const saving =
      current -
      estimate({
        ...data,
        date,
      }).low;
    if (saving > 0)
      alternatives.push({
        date,
        saving,
        days: Math.abs(offset),
      });
  }
  return alternatives.sort((a, b) => b.saving - a.saving || a.days - b.days)[0] || null;
}

export function dateGridMonth(month, currentDay, min = currentDay, max = '') {
  const [year, m] = month.split('-').map(Number);
  const start = new Date(Date.UTC(year, m - 1, 1)).getUTCDay();
  const last = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const cells = Array.from({length:last}, (_, index) => {
    const number = index + 1;
    const day = dateKey(year, m - 1, number);
    return { day, number, current: day === currentDay, past: day < min || (!!max && day > max) };
  });
  return { year, m, start, todayMonth: min.slice(0, 7), cells };
}

export function calendarMonth(x, month, choice, currentDay, estimate) {
  const grid = dateGridMonth(month, currentDay);
  const dateOnly = !isKnownService(x.type);
  const selectedRate = dayRate(choice);
  const nearby = dateOnly ? null : cheaperNearby(x, choice, estimate, currentDay);
  const baseline = x.date && !pickupError(x) ? estimate(x) : null;
  const selectedQuote = choice && !dateOnly ? estimate({ ...x, date: choice }) : null;
  const delta =
    choice && baseline ? (selectedQuote ?? estimate({ ...x, date: choice })).low - baseline.low : 0;
  const cells = grid.cells.map(cell => ({
    ...cell,
    quote: estimate({...x, date: cell.day}),
    past: cell.past || !!pickupError(x, cell.day),
    rate: dayRate(cell.day).amount,
  }));
  return { ...grid, dateOnly, selectedRate, nearby, delta, cells, selectedQuote };

}

export function calendarPanelMonth(data, selection, mode, currentDay, estimate) {
  if (selection.field) {
    const { min, max } = calendarDateWindow(data, selection.field, currentDay);
    return dateGridMonth(selection.monthKey, currentDay, min, max);
  }
  if (mode !== 'period')
    return calendarMonth(data, selection.monthKey, selection.calendarChoice, currentDay, estimate);
}

export function approximateMonthChoices(currentDay) {
  const [year, month] = currentDay.split('-').map(Number);
  return ['이번 달', '다음 달'].map((label, offset) => {
    const date = new Date(Date.UTC(year, month - 1 + offset, 1));
    const number = date.getUTCMonth() + 1;
    return { label, number, value: date.getUTCFullYear() + '년 ' + number + '월 중' };
  });
}
