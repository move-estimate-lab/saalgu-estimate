import { transportAnswer } from './lift-access';
import { helperAnswerForSummary, sharedStopHelpers } from './transport-options';
import type { EstimateForm, StopNumber } from '../../estimate/model/form';
import type {Preview} from '../../quote/contracts/preview';
import { floor, liftText, locationName, originLabel } from './place';
import {
  helpAvailable,
  homeCarry,
  vehicleOnly,
} from '@move-estimate-lab/quote-domain';
import { helperSummary } from '../../plan/model/display';
import { stopCharge } from '../../quote/model/charges';
function routePlaceLabel(data: EstimateForm, i: StopNumber) {
  const place = locationName(data, i);
  if (i === 1 && data.pending && place) return place + ' (상세 미정)';
  return place || (i === 1 && data.pending ? '미정' : '미입력');
}
function sharedCarryRole(data: EstimateForm, showCostNotes = true) {
  const help = sharedStopHelpers(data);
  if (!help) return '';
  // The service label already explains who carries. Only the head count is open.
  if (homeCarry(data) && help === helpAvailable) return '두 곳 모두 운반 인원은 상담 때 확인';
  return '두 곳 모두 ' + helperSummary(data, 0, showCostNotes);
}
function routeCarryOverview(data: EstimateForm, {quote, includeSource = true, showCostNotes = true}: {quote?: Preview; includeSource?: boolean; showCostNotes?: boolean} = {}) {
  const shared = sharedCarryRole(data, showCostNotes);
  const stops = ([0, 1] as const).map(i => {
    const help = helperAnswerForSummary(data, i);
    const role =
      homeCarry(data) && help === helpAvailable
        ? '함께 운반 · 인원은 상담 때 확인'
        : help && '고객 도움 ' + help;
    const charged = quote && stopCharge(quote, i)?.high;
    const method =
      vehicleOnly(data) || (i === 1 && data.pending) || !data[`a${i}`]
        ? ''
        : [floor(data[`f${i}`]), routeTransportLabel(data, i, {includeSource}) + (charged ? ' 포함' : '')]
            .filter(Boolean)
            .join(' · ');
    return [method, !shared && role].filter(Boolean).join(' · ');
  });
  return {
    shared,
    stops,
  };
}
function routeTransportLabel(data: EstimateForm, i: StopNumber, {includeSource = true} = {}) {
  if (vehicleOnly(data) || (i === 1 && data.pending)) return '';
  const method = transportAnswer(data, i);
  if (method) return method;
  const usable = data[`use${i}`] === '가능해요';
  const label = usable ? '엘리베이터 가능' : liftText(data, i);
  if (!label) return '운반 미정';
  return [label, includeSource && originLabel(i, data) && '건물 기록'].filter(Boolean).join(' · ');
}
export { routePlaceLabel, sharedCarryRole, routeCarryOverview, routeTransportLabel };
