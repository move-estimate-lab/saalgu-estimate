import type { EstimateDocument } from '../../../entities/estimate/adapter/estimate-document';
import type { planSnapshot } from '../../draft/plan-library';
export { estimateDocument } from '../../../entities/estimate/adapter/estimate-document';
export type { EstimateDocument } from '../../../entities/estimate/adapter/estimate-document';
export type ExportSnapshot = ReturnType<typeof planSnapshot>;
type Row = {label: string; value: string};
function rowText(row: Row) {
  return row.label + '  ' + row.value;
}

export function estimateText(doc: EstimateDocument) {
  const sections = [
    doc.title,
    ...doc.facts.map(rowText),
    doc.price && ['살구 예상 금액', doc.price.amount, ...doc.price.rows.map(rowText), doc.price.note].join('\n'),
    doc.route.stops.map(({label,address,floor,transport,facts,meeting}) => [
      label + '  ' + address.join(' · '),
      floor && rowText({label:'층수', value:floor}),
      transport && rowText(transport), ...(facts || []).map(rowText),
      meeting?.unit && '상세 주소  ' + meeting.unit, meeting?.place && '만날 곳  ' + meeting.place,
    ].filter(Boolean).join('\n')).join('\n\n'),
    doc.route.shared && rowText(doc.route.shared),
    ['이사 방식', ...doc.plan].join('\n'),
    doc.schedule.map(rowText).join('\n'),
    ['짐 목록', ...(doc.cargo.length ? doc.cargo.map(item => {
      const label = [item.name, item.specification].filter(Boolean).join(' · ');
      return [label + ' ' + item.count + '개', ...item.notes.map(note => '  비고  ' + note)].join('\n');
    }) : [doc.emptyCargo]), doc.packing.join(' · '), doc.cargoNote && '짐 메모  ' + doc.cargoNote].filter(Boolean).join('\n'),
  ];
  return sections.filter(Boolean).join('\n\n');
}
