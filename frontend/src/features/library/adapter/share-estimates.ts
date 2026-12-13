import type { ExportSnapshot } from '../export/document';
import { dateLabel } from '../../../entities/schedule/model/date-label';
import { libraryTime } from '../services/comparison';
import { band, serviceLabel } from '@move-estimate-lab/quote-domain';

type SavedEstimate = ExportSnapshot & {id:string; at:number};

export function shareEstimates(current: ExportSnapshot | null, saved: SavedEstimate[]) {
  function choice(id: string, source: string, snapshot: ExportSnapshot) {
    const {data, price} = snapshot;
    const route = [data.a0, data.a1].filter(Boolean).join(' → ');
    const amount = price.rangeOnly ? '방식별 견적' : band(price);
    const date = data.date ? dateLabel(data.date) : data.period || '날짜 미정';
    const title = [serviceLabel(data) || data.size, date].filter(Boolean).join(' · ');
    return {id, source, title, amount, route, snapshot: { data, price }};
  }
  return [
    ...(current ? [choice('current', '작성 중인 견적', current)] : []),
    ...saved.map(plan => choice(plan.id, libraryTime(plan.at) + ' 저장', plan)),
  ];
}
export type ShareChoice = ReturnType<typeof shareEstimates>[number];
