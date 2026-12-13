import { serviceLabel, truck } from '@move-estimate-lab/quote-domain';
import { planSizeLabel } from '../../../entities/plan/model/display';
import type { StaffRequestSummary } from '../contracts/request';

const dateFormat = new Intl.DateTimeFormat('ko-KR', {
  timeZone: 'Asia/Seoul',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
function searchable(value: string) {
  return value.toLowerCase().replace(/\s+/g, '');
}
export function staffListEntry(request: StaffRequestSummary) {
  const { plan } = request;
  const service =
    [plan.size === truck && planSizeLabel(plan), serviceLabel(plan)].filter(Boolean).join(' · ') ||
    '이사 방식 미정';
  const label = (request.bookingAmount ? '예약 ' + request.bookingAmount + '만 원 · ' : request.call ? '전화 요청 · ' : '') + service;
  const receipt = request.id.slice(0, 10);
  const date = new Date(request.created * 1000);
  const time = dateFormat.format(date);
  return {
    id: request.id,
    receipt,
    label,
    status: request.status,
    time,
    isoTime: date.toISOString(),
    search: searchable(label + request.status + receipt + time),
  };
}
export function matchesStaffFilter(entry: ReturnType<typeof staffListEntry>, filter: string) {
  return entry.search.includes(searchable(filter));
}
