import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { truck } from '@move-estimate-lab/quote-domain';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import type { EstimateForm } from '../../estimate/model/form';
import { dateLabel } from './date-label';
import { today } from './dates';

const storageTimes = {
  pickupTime: {
    field: 'pickupTime',
    date: 'date',
    timeLabel: '출발 시간',
    day: '맡기는 날',
    label: '출발 희망 시간',
    example: '예) 오전 9시',
    verb: '짐을 실을까요?',
  },
  deliveryTime: {
    field: 'deliveryTime',
    date: 'pickupDate',
    timeLabel: '도착 시간',
    day: '받는 날',
    label: '도착 희망 시간',
    example: '예) 오후 2시',
    verb: '짐을 받고 싶으세요?',
  },
} as const;

export type TripTime = keyof typeof storageTimes;
export type TripTextField = TripTime | 'storagePeriod';

const fields: readonly TripTextField[] = ['storagePeriod', ...Object.values(storageTimes).map(t => t.field)];

function isField(field: unknown): field is TripTextField {
  return typeof field === 'string' && fields.includes(field as TripTextField);
}

function isTime(field: unknown): field is TripTime {
  return typeof field === 'string' && Object.hasOwn(storageTimes, field);
}

// The same order decides which answers are displayed, requested or resumed.
// Unknown is a valid answer (''). A missing answer is undefined.
function active(data: EstimateForm): TripTextField[] {
  if (!hasStorage(data)) return data.size === truck ? ['pickupTime'] : [];
  return fields.filter(field => field !== 'storagePeriod' || !data.date || !data.pickupDate);
}

function next(data: EstimateForm) {
  return active(data).find(field => data[field] === undefined);
}

function write(data: EstimateForm, field: TripTextField, value: string) {
  // A hidden arrival field cannot reappear in a same-day estimate.
  if (field !== 'pickupTime' && !hasStorage(data)) return;
  data[field] = value.trim();
}

export const tripText = { fields, isField, isTime, active, next, write };

export function tripEntry(data: EstimateForm, field: TripTextField) {
  if (field === 'storagePeriod')
    return { label: '예상 보관 기간', example: '예) 2주', maxLength: estimateLimits.text };
  const entry = hasStorage(data) ? storageTimes[field] : { label: '희망 픽업 시간', example: '예) 오후 6시 이후' };
  return { label: entry.label, timeLabel: storageTimes[field].timeLabel, example: entry.example, maxLength: estimateLimits[field] };
}

// The pairings also name the controls in the shared schedule editor.
export function storageAppointment(data: EstimateForm, field: TripTime) {
  const { date, day } = storageTimes[field];
  const start = date === 'date';
  const period = start ? data.period : '';
  const deferred = start ? !!data.dateDeferred && !period : !!data.pickupDeferred;
  return {
    day,
    time: field,
    isToday: data[date] === today(),
    deferred,
    deferLabel: start ? '짐 맡기는 날 미정' : '받는 날 미정',
    calendar: {
      field: start ? ('moveDate' as const) : ('pickupDate' as const),
      label: '짐 ' + day,
      value: data[date] || '',
      emptyLabel: period || '',
    },
  };
}

export type StorageAppointment = ReturnType<typeof storageAppointment>;

export function storageTimeQuestion(data: EstimateForm, field: TripTime) {
  const { date, day, verb } = storageTimes[field];
  const when = data[date] ? dateLabel(data[date]).replace(/^\d+년 /, '') : day;
  return when + ' 몇 시쯤 ' + verb;
}

// Empty is a deliberate deferral. Older estimates may have no time answer at all.
export function storageTimeNote(data: EstimateForm, field: TripTime) {
  if (!hasStorage(data) || data[field] === undefined) return '';
  return storageTimes[field].label + ' · ' + (data[field] || '미정');
}

export function storageDay(data: EstimateForm, field: TripTime, day: string) {
  return [day, storageTimeNote(data, field)].filter(Boolean).join(' · ');
}
