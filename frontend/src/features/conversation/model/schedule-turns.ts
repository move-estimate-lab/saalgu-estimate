import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { dateLabel } from '../../../entities/schedule/model/date-label';
import {
  storageTimeQuestion,
  tripEntry,
  tripText,
  type TripTextField,
} from '../../../entities/schedule/model/requested-time';
import type { Turn } from './turn';

// History commands must stay stable for drafts from earlier versions.
// One declaration connects each free-text question to its editor and progress.
const presentation = {
  storagePeriod: { action: 'editChatDuration', title: '보관 기간', part: 3 },
  pickupTime: { action: 'editChatTime', title: '픽업 시간', part: 4 },
  deliveryTime: { action: 'editDeliveryTime', title: '도착 희망 시간', part: 4.5 },
} as const satisfies Record<TripTextField, { action: string; title: string; part: number }>;

export const scheduleReplies = tripText.fields.map((field) => {
  const { action, title, part } = presentation[field];
  return { field, action, progress: { step: 'schedule', title, part } };
});

function textTurn(estimate: EstimateForm, field: TripTextField): Turn {
  const question =
    field === 'storagePeriod'
      ? '짐을 얼마나 맡길 예정인가요?'
      : hasStorage(estimate)
        ? storageTimeQuestion(estimate, field)
        : '몇 시쯤 짐을 실으면 좋을까요?';
  const value = estimate[field];
  return {
    id: field,
    question,
    answer: value === '' ? '아직 미정이에요' : value,
    edit: { action: presentation[field].action, label: tripEntry(estimate, field).label },
  };
}

export function scheduleTurns(data: EstimateForm, van: boolean): Turn[] {
  const question = van ? '짐은 언제 도착지에서 받으세요?' : '짐은 언제 새집에서 받으세요?';
  const start =
    (data.date && dateLabel(data.date)) || data.period || (data.dateDeferred ? '아직 미정이에요' : undefined);
  const replies = tripText.active(data).map((field) => textTurn(data, field));
  if (!hasStorage(data))
    return [
      { id: 'schedule', edit: { action: 'revisedate', label: '이사 일정' }, question, answer: start },
      ...replies,
    ];
  return [
    {
      id: 'timing',
      question,
      answer: '보관 후에 받아요',
      edit: { action: 'editStorageTiming', label: '짐 보관' },
    },
    {
      id: 'storeDate',
      question: '언제 짐을 맡기세요?',
      answer: start,
      edit: { action: 'revisedate', label: '맡기는 날' },
    },
    {
      id: 'pickupDate',
      question: van ? '언제 도착지에서 짐을 받으세요?' : '언제 새집에서 짐을 받으세요?',
      answer:
        (data.pickupDate && dateLabel(data.pickupDate)) || (data.pickupDeferred ? '아직 미정이에요' : undefined),
      edit: { action: 'storagePlan', label: '받는 날' },
    },
    ...replies,
  ];
}
