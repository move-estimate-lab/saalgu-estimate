import { services } from '../../../entities/plan/model/catalog';
import { kitchenPacking } from '../../../entities/plan/model/kitchen-packing';
import { serviceOption, loadInfo, money } from '@move-estimate-lab/quote-domain';
import { chooseScope } from '@move-estimate-lab/quote-domain/selection';
import { packingQuoteCandidate } from '../../../entities/plan/services/packing-price';
import { selectedVanOption, vanOptions } from '../../../entities/plan/model/van-options';

function endpointDifference(quote, half) {
  const difference = (n) => (n === 0 ? '같음' : (n > 0 ? '+' : '−') + money(Math.abs(n)));
  return (
    '반포장 대비 하한 ' +
    difference(quote.low - half.low) +
    ' · 상한 ' +
    difference(quote.high - half.high)
  );
}

function pendingSurchargeLabel(quote) {
  const extras = [];
  if (quote.pendingCosts?.includes('날짜')) extras.push('날짜 할증');
  if (quote.pendingCosts?.includes('운반')) extras.push('미정인 운반 추가비');
  return extras.length ? extras.join('·') + ' 별도' : '';
}

export { pendingSurchargeLabel, endpointDifference };

export function packingOptions(data, estimate) {
  const half = serviceOption(data, '반포장이사');
  const activeStaff = kitchenPacking.applies(data) ? kitchenPacking.read(data) : undefined;
  return ['필요해요', '필요 없어요']
    .sort((a, b) => Number(b === activeStaff) - Number(a === activeStaff))
    .map((staff) => {
      const candidate = packingQuoteCandidate(data, staff);
      const quote = estimate(candidate);
      const active = activeStaff === staff;
      const label = staff === '필요해요' ? '주방·옷 포장 포함' : '주방·옷은 직접';
      return {
        staff,
        active,
        label,
        quote,
        difference: loadInfo(data).known ? endpointDifference(quote, half) : null,
      };
    });
}

export function carryComparisonOptions(data, preview, previewKey, estimateWithHelp) {
  const candidate = structuredClone(data);
  chooseScope(candidate, '일반이사');
  const selected = (preview && previewKey) || selectedVanOption(data)?.key;
  return [
    ...vanOptions.filter(option => option.help).map(({ help, key, title }) => ({ answer: help, key, label: title })),
    { answer: '미정', key: '', label: '도울 인원 미정' },
  ].map(({ answer, key, label }) => {
    const previewing = Boolean(preview && key);
    return {
      answer, label,
      selected: Boolean(key && selected === key),
      command: previewing ? 'previewVan' : 'applyService',
      value: previewing ? key : '일반이사',
      actionLabel: previewing ? '보기' : '선택',
      quote: estimateWithHelp(candidate, answer),
    };
  });
}

export function rateDescription(option) {
  if (option.help === '있음') return '집 안부터 기사님과 함께 옮겨요.';
  if (option.help === '없음') return '포장과 정리는 직접 해요. 추가 인력 1명이 포함돼요.';
  if (option.staff === '필요해요') return '주방 짐과 옷 포장, 새집 정리를 포함해요.';
  return services[option.type];
}
