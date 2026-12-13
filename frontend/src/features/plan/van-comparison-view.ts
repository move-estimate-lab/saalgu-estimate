import type { EstimateForm } from '../../entities/estimate/model/form';
import { band } from '@move-estimate-lab/quote-domain';
import { needsInstallationCheck } from '../../entities/inventory/model/handling';
import { estimate } from '../../entities/quote/preview';
import { distanceCaption } from '../../entities/quote/model/price-labels';
import { vanOptions } from '../../entities/plan/model/van-options';
import { vanRateSelection, vanRateSummary } from './services/van-comparison';

type Visit = { key: string; path: string; inJourney: boolean };

export function vanComparisonView(data: EstimateForm, visit: Visit) {
  const selection = vanRateSelection(data, visit.key);
  const { selected, candidate } = selection;
  const options = vanOptions.filter(option => option.key !== 'unsure').map(option => ({
    ...option, selected: selected === option.key, price: '',
  }));
  const panel = { path: visit.path, options };
  if (!selected) return { ...panel, result: undefined };
  const quote = estimate(candidate);
  const { saved, count, exclusion, basis, option } = vanRateSummary(data, selection, quote);
  const action = saved ? '입력하던 화면으로'
    : visit.inJourney && option?.confirm ? option.confirm : '이 조건으로 변경';
  return {
    ...panel,
    result: {
      saved, option, action, candidate, quote, amount: band(quote),
      basis: [selected === 'current' ? '장소별로 정한 조건' : saved ? '현재 선택' : '', ...basis].filter(Boolean).join(' · '),
      exclusions: [distanceCaption(candidate), exclusion, needsInstallationCheck(candidate) && '분리·설치 별도'].filter(Boolean).join(' · '),
      cargoAction: count ? '짐 수정' : '짐 추가',
    },
  };
}
