import { band, distanceBasis, effectiveDistance } from '@move-estimate-lab/quote-domain';
import { optionExclusions } from '../../quote/model/pending-cost';
import type { Preview } from '../../quote/contracts/preview';
import type { EstimateForm } from '../model/form';
import { cargoItems, type CargoItem } from '../../inventory/model/document';
import { storageDay } from '../../schedule/model/requested-time';
import { dateLabel } from '../../schedule/model/date-label';
import { packingAnswers } from '../../inventory/model/packing-check';
import { tripRequests } from '../../plan/model/van-trip';
import { missingDateStatus } from '../../schedule/model/dates';
import { reviewStops } from './stops';
import { reviewPlanDescription } from '../services/plan-description';

type Row = { label: string; value: string };
export type EstimateSource = { data: EstimateForm; price?: Preview; at?: number };
export type EstimateDocument = {
  title: string;
  facts: Row[];
  schedule: Row[];
  route: ReturnType<typeof reviewStops>;
  plan: string[];
  storage: ReturnType<typeof reviewPlanDescription>;
  cargo: CargoItem[];
  emptyCargo: string;
  packing: string[];
  cargoNote?: string;
  price?: { amount: string; rows: Row[]; note: string };
};

export function estimateDocument(
  { data, price, at }: EstimateSource,
  {
    includePrice = false,
    includePendingHelp = false,
    audience = 'customer',
  }: { includePrice?: boolean; includePendingHelp?: boolean; audience?: 'customer' | 'staff' } = {},
): EstimateDocument {
  const description = reviewPlanDescription(data);
  const schedule: Row[] = [
    {
      label: description.storage ? '짐 맡기는 날' : '이사 날짜',
      value: storageDay(data, 'pickupTime', data.date ? dateLabel(data.date) : data.period || missingDateStatus(data)),
    },
  ];
  if (description.storage) {
    schedule.push({
      label: '짐 받는 날',
      value: storageDay(data, 'deliveryTime', description.pickup),
    });
    const period = description.duration;
    if (period) schedule.push({ label: '보관 기간', value: period.replace(/^보관 /, '') });
  }
  schedule.push(...tripRequests(data));
  const facts: Row[] = [];
  if (price?.quotedOn) facts.push({ label: '견적일', value: dateLabel(price.quotedOn) });
  else if (at && Number.isFinite(at))
    facts.push({
      label: '저장일',
      value: new Intl.DateTimeFormat('ko-KR', { dateStyle: 'long', timeZone: 'Asia/Seoul' }).format(at),
    });
  facts.push({ label: '예상 차량', value: price?.vehicle || '미정' });
  const packing = packingAnswers(data);
  const doc: EstimateDocument = {
    title: includePrice ? '이사 견적 요약' : '이사 조건',
    facts,
    schedule,
    route: reviewStops(data, { showCostNotes: includePrice, includePendingHelp, audience }),
    storage: description,
    plan: [description.plan || '이사 방식 미정', ...description.extra],
    cargo: cargoItems(data),
    emptyCargo: packing.length ? '' : data.inventoryDeferred ? '미정' : '미입력',
    packing,
    cargoNote: data.cargo || undefined,
  };
  if (!includePrice || !price) return doc;
  const rows: Row[] = [];
  const distance = effectiveDistance(data);
  rows.push({
    label: '거리',
    value: price.distanceBasis || (distance ? distanceBasis(distance) : '미정'),
  });
  if (price.missing?.length) rows.push({ label: '미반영', value: price.missing.join('\n') });
  if (price.rangeOnly) {
    for (const option of price.options || [])
      rows.push({
        label: option.label || option.type,
        value: [band(option), optionExclusions(option)].filter(Boolean).join(' · '),
      });
  } else if (price.lines?.length) {
    rows.push({
      label: '금액 내역',
      value: price.lines
        .map((line) => line.label + ' · ' + (line.low === 0 && line.high === 0 ? '추가금 없음' : band(line)))
        .join('\n'),
    });
  }
  doc.price = {
    amount: price.rangeOnly ? '방식별 예상 비용' : band(price),
    rows,
    note: price.fixedAmount
      ? '입력한 조건의 고정 견적이에요. 예약금과 배차는 별도로 확인해요.'
      : '살구 예상 견적 · 최종 금액은 상담 후 달라질 수 있어요.',
  };
  return doc;
}
