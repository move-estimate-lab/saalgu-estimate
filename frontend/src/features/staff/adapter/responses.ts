import { readConsultation } from './consultation';
import { summaryPlanFields } from '@move-estimate-lab/quote-domain/intake';
import { staffStatuses, type StaffRequestSummary, type StaffStatus } from '../contracts/request';

export function readStaffList(raw: unknown): StaffRequestSummary[] {
  if (
    !Array.isArray(raw) ||
    !raw.every(
      (row) =>
        row &&
        typeof row.id === 'string' &&
        Number.isFinite(row.created) &&
        staffStatuses.includes(row.status) &&
        row.plan &&
        typeof row.call === 'boolean' &&
        (row.bookingAmount == null || (Number.isSafeInteger(row.bookingAmount) && row.bookingAmount > 0)) &&
        (row.service === null || typeof row.service === 'string') &&
        summaryPlanFields.every((field) => row.plan[field] === null || typeof row.plan[field] === 'string'),
    )
  )
    throw Error('상담 목록을 읽지 못했어요.');
  return raw.map(({ id, created, status, call, bookingAmount, service, plan }) => ({
    id,
    created,
    status,
    call,
    bookingAmount,
    service,
    plan: Object.fromEntries(summaryPlanFields.map((key) => [key, plan[key]])) as StaffRequestSummary['plan'],
  }));
}

export function readChecklist(raw: unknown): string[] {
  if (!Array.isArray(raw) || !raw.every((item) => typeof item === 'string'))
    throw Error('확인 항목을 읽지 못했어요.');
  return raw;
}

function statusValue(value: unknown): StaffStatus {
  const match = staffStatuses.find((status) => status === value);
  if (!match) throw Error('상담 상태를 읽지 못했어요.');
  return match;
}

export function readStaffStatus(raw: unknown) {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('status' in raw) ||
    !('conflict' in raw) ||
    typeof raw.conflict !== 'boolean'
  )
    throw Error('상담 상태를 읽지 못했어요.');
  return { value: statusValue(raw.status), conflict: raw.conflict };
}

export function readStaffDetail(raw: unknown) {
  if (
    !raw ||
    typeof raw !== 'object' ||
    !('status' in raw) ||
    !('reviewed' in raw) ||
    !('name' in raw) ||
    typeof raw.name !== 'string' ||
    !('phone' in raw) ||
    typeof raw.phone !== 'string'
  )
    throw Error('신청 내용을 읽지 못했어요.');
  const photos =
    'photos' in raw && Array.isArray(raw.photos)
      ? raw.photos.filter(
          (src): src is string => typeof src === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(src),
        )
      : [];
  return {
    customer: {
      name: raw.name,
      phone: raw.phone,
      contactTime: 'contactTime' in raw && typeof raw.contactTime === 'string' ? raw.contactTime : undefined,
    },
    status: statusValue(raw.status),
    photos,
    review: {
      checked: readChecklist(raw.reviewed),
      obsolete: 'invalidLegacyChecks' in raw ? readChecklist(raw.invalidLegacyChecks) : [],
    },
    estimate: readConsultation(raw),
  };
}
