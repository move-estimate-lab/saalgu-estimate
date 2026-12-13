import { tariffText } from '../../../entities/quote/model/tariff-text';
import { activeLargeItemStatus } from '../../../entities/inventory/model/packing-check';
import { planPriceScope } from '../../../entities/quote/model/price-labels';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import type { InventoryTarget } from '../../../entities/inventory/model/types';
import type { Preview } from '../../../entities/quote/contracts/preview';
import {
  band,
  distanceBasis,
  effectiveDistance,
  homeCarry,
  isKnownService,
  movingHelpCost,
  names,
  truck,
  vehicleOnly,
} from '@move-estimate-lab/quote-domain';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { carryCostSummary } from '../../../entities/quote/model/charges';
import { sameDayStorage, storageSummary } from '../../../entities/schedule/services/storage';
import { dockBasis, priceBasis } from '../../../entities/quote/model/price-basis';

function compactBasis(data: EstimateForm, quote: Preview) {
  if (sameDayStorage(data)) return storageSummary(data);
  if (hasStorage(data)) return [dockBasis(data), priceBasis(quote)].join(' · ');
  if (homeCarry(data)) return dockBasis(data);
  const distance = effectiveDistance(data);
  if (distance) return distanceBasis(distance);
  if (
    data.size !== truck &&
    !data.inventory?.length &&
    !activeLargeItemStatus(data) &&
    quote.pendingCosts?.includes('짐')
  )
    return tariffText.distance.limit + ' 이내 · 짐 미반영';
  if (vehicleOnly(data) && data.inventory?.length && quote.pendingCosts?.includes('날짜'))
    return tariffText.distance.limit + ' 내 · 할증 별도';
  return tariffText.distance.included;
}

export type CompactQuote = {
  data: EstimateForm & InventoryTarget;
  quote: Preview;
  vanStep: string;
  streetInput?: StopNumber;
};

export function compactPriceSummary({ data, quote, vanStep, streetInput }: CompactQuote) {
  // A street typed after Back stays local until the customer sends it. The
  // displayed amount still belongs to the last confirmed route.
  const previousStreet =
    streetInput !== undefined && data[`a${streetInput}`] && !(streetInput === 0 ? data.originPending : data.pending)
      ? '기존 ' + names[streetInput] + ' 기준'
      : '';
  const loadPending = data.size === truck && !data.inventory?.length;
  const carry = vanStep === 'cargo' && homeCarry(data) ? carryCostSummary(data, quote) : {};
  // The route has a price before the first item. Keep the missing condition
  // visible while quantities change and when the last item is removed.
  const basis =
    (loadPending || carry.included) && homeCarry(data) && !hasStorage(data)
      ? movingHelpCost(data).label
      : compactBasis(data, quote);
  return {
    fixed: !!quote.fixedAmount,
    amount: band(quote),
    persistBasis: Boolean(previousStreet || loadPending || carry.exclusion),
    basis: loadPending || (previousStreet && quote.pendingCosts?.includes('짐'))
      ? '짐 미반영 · ' + (previousStreet || basis)
      : previousStreet || basis,
    included: carry.included || '',
    exclusion: carry.included ? carry.exclusion : '',
  };
}

export function dockAccessibleName(
  title: string,
  visibleDetails: string[],
  data: EstimateForm & InventoryTarget,
  quote: Preview | null,
) {
  const details = [...visibleDetails];
  if (quote && !quote.rangeOnly) {
    details.push(dockBasis(data), priceBasis(quote));
    if (isKnownService(data.type) && !hasStorage(data)) details.push(planPriceScope(data));
  }
  const uniqueDetails = new Set(details.flatMap((detail) => detail.split(' · ')).filter(Boolean));
  return [title, ...uniqueDetails].join(' · ');
}

type Rate = Extract<Preview, { rangeOnly: true }>['options'][number];

function rateName(option: Rate) {
  if (option.help) return option.help === '있음' ? '함께' : '집 안까지';
  switch (option.type) {
    case '단순 운송': return '차량만';
    case '포장이사': return '포장';
    case '반포장이사': return '반포장';
    case '일반이사': return '일반';
    default: return option.label;
  }
}

// Keep each range attached to its own service. Their combined min/max
// could mask an edit and would look like a single selected service.
export function comparisonAmounts(options: Rate[]) {
  return options.map((option) => {
    const amount = band(option);
    return { label: rateName(option), amount, description: option.label + ' ' + amount };
  });
}
