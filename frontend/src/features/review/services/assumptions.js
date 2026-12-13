import { tariffText } from '../../../entities/quote/model/tariff-text';
import { sameDayStorage } from '../../../entities/schedule/services/storage';
import { measuredRooms } from '../../../entities/inventory/model/loose-items';
import { activeLargeItemStatus, isHouseholdPacking } from '../../../entities/inventory/model/packing-check';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import {
  band,
  homeCarry,
  loadInfo,
  noBulkyItems,
  names,
  unknown,
  storageIncludesPacking,
} from '@move-estimate-lab/quote-domain';
import { distanceCaption } from '../../../entities/quote/model/price-labels';
import { pendingCostLabel } from '../../../entities/quote/model/pending-cost';
import { chargeFor, stopCharge } from '../../../entities/quote/model/charges';
import { inventoryBasis, separateCargo } from '../../../entities/inventory/model/summary';
import { needsInstallationCheck } from '../../../entities/inventory/model/handling';
export function reviewCharges(data, q) {
  const notes = [];
  const extra = [];
  const included = [];
  if (!q.rangeOnly) {
    if (data.type === '포장이사' && data.staff === '상담 후 결정') extra.push('주방·옷 포장비');
    if (hasStorage(data)) {
      const fee = chargeFor(q, 'storage');
      if (sameDayStorage(data)) included.push('보관소 경유 · 운반 2회');
      else if (fee) included.push(fee.label + ' ' + band(fee));
      else extra.push('보관료');
      if (data.storagePacking && !['일반이사','단순 운송'].includes(data.storagePacking)) {
        if (storageIncludesPacking(data)) included.push('포장비');
        else extra.push('포장비');
      }
    }
  }
  if (isHouseholdPacking(data) && !q.rangeOnly) {
    if (measuredRooms(data.looseBreakdown)) notes.push('수납공간으로 센 잔짐은 상담에서 비용 확인');
    else if (noBulkyItems(data) && data.size !== unknown) {
      if (data.looseItemStatus === '없어요') notes.push('등록한 짐 없이 ' + data.size + ' 기본 운송비 기준');
      else if (data.looseBoxCount && q.vehicle === loadInfo({ size: data.size }).vehicle)
        notes.push('잔짐 ' + data.looseBoxCount + '박스 · ' + data.size + ' 기본 운송 범위');
    }
  }
  const bulky = chargeFor(q, 'handling');
  if (bulky && !q.rangeOnly) included.push('큰 짐 ' + band(bulky));
  if (q.pendingCosts?.includes('짐') && !activeLargeItemStatus(data)) extra.push('짐에 따른 추가비');
  if (q.pendingCosts?.includes('운반')) {
    const uncertain = q.pendingCarryStops?.map((i) => names[i]) ?? names.filter((_, i) =>
      (i === 0 ? data.originPending : data.pending) || !data['a' + i] || data['way' + i] === '상담 후 결정');
    extra.push(
      uncertain.length === 2
        ? '출발·도착 운반 추가비'
        : uncertain.length
          ? uncertain[0] + ' 운반 추가비'
          : '미정인 운반 추가비',
    );
  }
  if (q.pendingCosts?.includes('날짜')) extra.push('날짜 할증');
  if (q.pendingCosts?.includes('인력')) extra.push(homeCarry(data) ? '예상 외 인력' : '추가 인력');
  if (q.pendingCosts?.includes('추가 요청')) extra.push('메모·추가 요청 비용');
  if (q.pendingCosts?.includes('별도 견적')) {
    const separate = separateCargo(data);
    extra.push(separate.length ? separate.join('·') + ' 취급비' : pendingCostLabel('별도 견적'));
  }
  if (q.pendingCosts?.includes('분해·설치')) extra.push(pendingCostLabel('분해·설치', data.inventory));
  else if (needsInstallationCheck(data)) extra.push('분리·설치비');
  const labor = chargeFor(q, 'labor');
  if (labor?.high) included.push('운반 인력 ' + band(labor));
  if (data.size === unknown && data.inventory?.length && !q.rangeOnly)
    notes.push(inventoryBasis(data) + ' · ' + q.vehicle + ' 기준');
  const schedule = chargeFor(q, 'schedule');
  if (schedule?.high) included.push(schedule.label + ' ' + band(schedule));
  for (const [i, name] of names.entries()) {
    const charge = stopCharge(q, i);
    if (charge?.high) included.push(name + ' ' + charge.summary + ' ' + band(charge));
  }
  return { notes, extra, included };
}

// Keep the list of omissions common to all offers next to the prices. A
// charge unique to one option belongs on that option, not on every service.
export function comparisonTerms(data, quote) {
  const pending = quote.pendingCosts || [];
  const scope = data.size === unknown
    ? data.inventory?.length ? inventoryBasis(data) + '만 반영' : '평수·짐 미정'
    : '';
  const distance = pending.includes('거리') ? tariffText.distance.limit + ' 이내' : distanceCaption(data);
  const excluded = ['짐', '운반', '날짜', '별도 견적', '분해·설치', '추가 요청'];
  return {
    basis: [distance, scope].filter(Boolean).join(' · '),
    excluded: [
      ...pending.filter(key => excluded.includes(key)).map(key => pendingCostLabel(key, data.inventory)),
      quote.options?.some(option => option.carryExtra) && '집 안 운반 추가비',
    ].filter(Boolean).join(', '),
  };
}
