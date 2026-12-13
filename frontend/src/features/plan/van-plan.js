import { tariffText } from '../../entities/quote/model/tariff-text';
import { band, distanceBasis, effectiveDistance, isKnownService } from '@move-estimate-lab/quote-domain';
import { originDeferred } from '../../entities/address/model/place';
import { estimate } from '../../entities/quote/preview';
import { selectedVanOption, vanComparisonDraft, vanOptions, vanScopeAnswer } from '../../entities/plan/model/van-options';

function scopeDistance(plan) {
  const distance = effectiveDistance(plan);
  if (distance) return distanceBasis(distance) + ' 기준';
  if (plan.pending && !plan.a1) return '도착지 미정 · ' + tariffText.distance.included;
  if (originDeferred(plan)) return '출발지 미정 · ' + tariffText.distance.included;
  return tariffText.distance.included + ' · 초과 거리 별도';
}

export function vanScopeView(plan) {
  const hasItems = Boolean(plan.inventory?.length);
  const selected = selectedVanOption(plan);
  const options = vanOptions.map(option => ({
    ...option,
    selected: selected === option,
    price: hasItems && isKnownService(option.type) ? band(estimate(vanComparisonDraft(plan, option.key))) : '',
  }));
  return {
    options,
    otherSelection: selected ? undefined : vanScopeAnswer(plan),
    distance: scopeDistance(plan),
    comparison: hasItems ? '방식별 비용 비교' : '기본요금 비교',
  };
}
