import { customerHelpers, helperChoices, helpAvailable, names } from '@move-estimate-lab/quote-domain';
import { stopChoices } from '@move-estimate-lab/quote-domain/estimate-record';
import { floorTransport } from './transport';

export function canAskStopHelpers(data, index, intent = 'ask') {
  return stopChoices.available(data, index, 'helpers', intent);
}

export function stopNoteExample(index) {
  return index ? '예) 새집 책장도 옮겨 주세요' : '예) 경비실 연락, 장롱 폐기';
}

export function carryDetailsTitle(data, index) {
  return names[index] + (canAskStopHelpers(data, index) ? ' 운반 인원·메모' : ' 운반 메모');
}

export function helperAnswerForSummary(data, index, { includePending = false } = {}) {
  if (!canAskStopHelpers(data, index, 'edit') || !data['a' + index]) return '';
  const answer = customerHelpers(data, index);
  return !includePending && answer === '미정' ? '' : answer;
}

export function sharedStopHelpers(data) {
  const help = helperAnswerForSummary(data, 0);
  return help && help === helperAnswerForSummary(data, 1) ? help : '';
}

export function transportMethodLabel(method, audience) {
  return audience === 'staff' && method === '상담 후 결정' ? '미정' : method;
}

function availableTransport(data, i) {
  return floorTransport(data, i);
}
function wayOptions(data, i) {
  return availableTransport(data, i).map(({ method }) => method);
}

export { availableTransport, wayOptions };

const helperLabels = {
  없음: '없어요',
  [helpAvailable]: '도울 분은 있지만 몇 명인지는 몰라요',
  미정: '도울 분이 있을지 모르겠어요',
};

export const stopHelperOptions = [
  ...helperChoices.filter(value => value !== helpAvailable && value !== '미정'),
  helpAvailable, '미정',
].map(value => ({
  value,
  label: helperLabels[value] || value,
  summary: value,
}));
