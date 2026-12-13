import { answerHelp } from '../../plan/model/conditions';
import { band, carryAtStop, priceEstimate } from '@move-estimate-lab/quote-domain';
// The price for an unchosen alternative must not depend on which options
// have already been previewed by the server in this browser tab.
function estimateWithHelp(data, answer) {
  const candidate = {
    ...data,
  };
  answerHelp(candidate, answer);
  return priceEstimate(candidate);
}

// An equipment base can already be included while a floor surcharge
// is still unknown. A range on its own would imply both are covered.
function transportCharge(data, { stop, method }) {
  const { charge, reason } = carryAtStop(data, { stop, method });
  if (reason === 'method') return { price: '' };
  if (reason === 'stairs-access') return { price: '상담 후 확인', detail: '계단 구간에 따라 계산' };
  if (reason === 'address') return { price: '주소 확인 후 계산' };
  if (!charge) return { price: '층수 확인 후 계산' };
  if (!charge.high) return { price: '추가금 없음' };
  const baseOnly = reason === 'floor' || reason === 'equipment-access';
  return { price: (baseOnly ? '기본 ' : '') + '+' + band(charge) };
}
export { estimateWithHelp, transportCharge };
