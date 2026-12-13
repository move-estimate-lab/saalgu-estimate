import { names } from '@move-estimate-lab/quote-domain';
import { chargeKind, chargeStop } from '../adapter/charge';

export function chargeFor(quote, kind) {
  return quote.lines?.find((line) => chargeKind(line) === kind);
}

export function stopCharge(quote, index) {
  return quote.lines?.find((line) => chargeStop(line) === index);
}

export function carryCostSummary(data, quote) {
  if (!quote.pendingCosts?.includes('운반')) return {};
  const charges = names.map((_, index) => stopCharge(quote, index));
  if (quote.pendingCarryStops?.length === 2)
    return { exclusion: charges.some(Boolean) ? '운반비 일부 미정' : '출발·도착 운반비 미정' };
  if (quote.pendingCarryStops?.length === 1) {
    const stop = quote.pendingCarryStops[0];
    const other = charges[1 - stop];
    return {
      included: other ? other.label + ' 반영' : '',
      exclusion: (stop ? '도착' : '출발') + ' 추가비 미정',
    };
  }
  if (charges.filter(Boolean).length === 1)
    return {
      included: charges.find(Boolean).label + ' 반영',
      exclusion: charges[0] ? '도착 추가비 미정' : '출발 추가비 미정',
    };
  return {
    exclusion:
      charges.some(Boolean) || data.way0 || data.way1 ? '운반비 일부 미정' : '운반 추가비 제외',
  };
}
