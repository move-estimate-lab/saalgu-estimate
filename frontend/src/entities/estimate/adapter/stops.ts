import { stopPrompts, type StopPrompt } from '../../address/model/stop-prompts';
import { liftRestrictionLabel } from '../../address/model/lift-access';
import {
  canAskStopHelpers,
  helperAnswerForSummary,
  sharedStopHelpers,
  transportMethodLabel,
} from '../../address/model/transport-options';
import { floorUnknown, helpAvailable, homeCarry, names, vehicleOnly } from '@move-estimate-lab/quote-domain';
import { floor, locationName } from '../../address/model/place';
import { placeLine, reviewAddressLines } from '../model/summary';
import type { EstimateForm, StopNumber } from '../model/form';

export type StopFact = { label: string; value: string; prompt?: StopPrompt };

// Helpers already have a combined line when the same people help at both stops.
function choiceFacts(data: EstimateForm, index: StopNumber) {
  return stopPrompts
    .applicable(data, index, 'edit')
    .filter((prompt) => prompt.field !== 'helpers')
    .map((prompt) => ({
      label: prompt.title,
      value: stopPrompts.view(data, prompt).summary ?? '미입력',
      prompt,
    }));
}

export function stopChoiceLines(data: EstimateForm, index: StopNumber) {
  return choiceFacts(data, index).map((fact) => fact.label + ' · ' + fact.value);
}

export interface ReviewStopModel {
  index: StopNumber;
  label: string;
  address: string[];
  empty?: boolean;
  floor?: string;
  unitAction?: string;
  detailsLabel?: string;
  transport?: { label: string; value: string };
  facts?: StopFact[];
  meeting?: { place: string; unit: string };
}

function helperLabel(answer: string) {
  return answer === helpAvailable ? '도움 가능 (인원 미정)' : answer;
}

type RouteOptions = {
  showCostNotes?: boolean;
  includePendingHelp?: boolean;
  audience?: 'customer' | 'staff';
};
export function reviewStops(
  data: EstimateForm,
  { showCostNotes = true, includePendingHelp = false, audience = 'customer' }: RouteOptions = {},
) {
  const count = sharedStopHelpers(data);
  const shared = count
    ? {
        label: '함께 들 사람',
        value: [helperLabel(count), '두 곳 모두', showCostNotes && !homeCarry(data) && '추가 인력비 미반영']
          .filter(Boolean)
          .join(' · '),
      }
    : null;
  const stops = ([0, 1] as const).map((index): ReviewStopModel => {
    const label = names[index];
    if (!data[`a${index}`] || (index === 1 && data.pending))
      return {
        index,
        label,
        empty: !data[`a${index}`],
        address: [(data[`a${index}`] && placeLine(data, index)) || '주소 미정'],
      };
    if (vehicleOnly(data))
      return {
        index,
        label,
        address: [locationName(data, index)],
        meeting: { place: data[`handoff${index}`] || '', unit: data[`detail${index}`] || '' },
      };
    const way = data[`way${index}`];
    const level = data[`f${index}`];
    const help = helperAnswerForSummary(data, index, { includePending: includePendingHelp });
    const memo = data[`n${index}`];
    const facts: StopFact[] = [];
    const restriction = liftRestrictionLabel(data, index);
    if (restriction) facts.push({ label: '엘리베이터', value: restriction });
    facts.push(...choiceFacts(data, index));
    if (!shared && help) facts.push({ label: '함께 들 사람', value: helperLabel(help) });
    if (memo) facts.push({ label: '운반 메모', value: memo });
    const method = way === '계단' || way === '엘리베이터' ? way + ' 이용' : transportMethodLabel(way, audience);
    return {
      index,
      label,
      address: reviewAddressLines(data, index),
      unitAction: data[`block${index}`] || data[`detail${index}`] ? '상세주소 수정' : '상세주소 추가',
      detailsLabel: canAskStopHelpers(data, index, 'edit')
        ? help || memo
          ? '인원·메모 수정'
          : '인원·메모 입력'
        : memo
          ? '운반 메모 수정'
          : '운반 메모 남기기',
      floor: level && !floorUnknown(level) ? floor(level) : '미정',
      transport: {
        label: '운반',
        value: method || '미정',
      },
      facts,
    };
  });
  return { stops, shared };
}
