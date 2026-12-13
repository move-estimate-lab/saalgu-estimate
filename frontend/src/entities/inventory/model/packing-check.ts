import type { EstimateForm } from '../../estimate/model/form';
import { readSelection } from '@move-estimate-lab/quote-domain/selection';
import { reminders } from './catalog-display';
import { breakdownLabel, recordBreakdown } from './loose-items';
import { hasInventoryAnswer, noBulkyItems, truck, unknown } from '@move-estimate-lab/quote-domain';

export const largeItemAnswers = ['목록이 전부예요', '나중에 확인'] as const;
export const looseItemAnswers = ['있어요', '없어요', '나중에 확인'] as const;

export function isHouseholdPacking(estimate: EstimateForm) {
  return estimate.size !== truck && readSelection(estimate).packing === '포장이사';
}

// All household moves have an optional inventory turn. Only full packing
// needs the extra reminders and the estimate of loose items.
export function asksHouseholdInventory(estimate: EstimateForm) {
  return !!estimate.size && estimate.size !== truck;
}

// Older saved estimates may have reached review without the inventory turn.
export function offerCargoOnReview(estimate: EstimateForm) {
  if (noBulkyItems(estimate) || estimate.inventoryDeferred || estimate.inventory?.length || estimate.cargo ||
      estimate.size === truck || estimate.size === unknown) return false;
  const { packing } = readSelection(estimate);
  return packing === '일반이사' || packing === '반포장이사';
}

export function activeLargeItemStatus(estimate: EstimateForm) {
  return isHouseholdPacking(estimate) || noBulkyItems(estimate) ? estimate.largeItemStatus : undefined;
}

export function missingLargeItems(estimate: EstimateForm) {
  const selected = new Set(estimate.inventory?.map(item => item.name));
  const integrated = estimate.inventory?.some(item =>
    item.name === '세탁기' && /워시타워|콤보세탁기|세탁기건조기|세탁건조 일체형/.test(item.description ?? ''));
  const examples = [...reminders];
  if (selected.has('세탁기') && !integrated) examples.push('건조기');
  return examples.filter(name => !selected.has(name));
}

export function largeItemQuestion(estimate: EstimateForm) {
  const missing = missingLargeItems(estimate);
  return missing.length ? missing.join('·') + '도 옮기세요?' : '추가로 옮길 큰 짐이 있나요?';
}

// The packing journey already asks once after a short list. For other
// household lists use the existing footer, with no extra question to dismiss.
export function inventoryRecall(estimate: EstimateForm) {
  if (!asksHouseholdInventory(estimate) || estimate.largeItemStatus ||
      !estimate.inventory?.length || needsLargeItemReminder(estimate)) return '';
  const missing = missingLargeItems(estimate);
  if (!missing.length) return '';
  const priority = estimate.inventory.length > 1 || missing.includes('건조기')
    ? ['건조기', '에어컨'].filter(item => missing.includes(item))
    : [];
  const examples = [...new Set([...priority, ...missing])];
  return examples.slice(0, 2).join('·') + '도 옮기세요?';
}

export function looseAnswerValue(estimate: EstimateForm) {
  let loose = estimate.looseItemStatus;
  if (loose === '있어요') loose = estimate.looseBoxCount ? '약 ' + estimate.looseBoxCount + '박스' : '있어요 · 수량 미정';
  return breakdownLabel(estimate.looseBreakdown) || loose;
}

export function packingAnswerValues(estimate: EstimateForm) {
  if (!isHouseholdPacking(estimate)) return noBulkyItems(estimate) ? { large: '없어요' } : {};

  return {
    large: noBulkyItems(estimate)
      ? '없어요' : estimate.largeItemStatus,
    loose: looseAnswerValue(estimate),
  };
}

export function packingAnswers(estimate: EstimateForm) {
  const { large, loose } = packingAnswerValues(estimate);
  return [large && '큰 짐 · ' + large, loose && '잔짐 · ' + loose].filter((line): line is string => Boolean(line));
}

export function needsLargeItemReminder(estimate: EstimateForm) {
  const rows = estimate.inventory?.length ?? 0;
  return isHouseholdPacking(estimate) && !estimate.largeItemStatus &&
    rows > 0 && rows <= 2 && missingLargeItems(estimate).length > 0;
}

export type PackingAnswerField = 'largeItemStatus' | 'looseItemStatus';

export function writePackingAnswer(estimate: EstimateForm, field: PackingAnswerField, value: string) {
  delete estimate.inventoryDeferred;
  estimate[field] = value;
  if (field === 'looseItemStatus') delete estimate.looseBreakdown;
  if (field === 'looseItemStatus' && value !== '있어요') delete estimate.looseBoxCount;
}

// Omitting this step and deliberately postponing it mean different things at handoff.
// Returning to the list must not throw away a separate answer about boxes.
export function deferInventory(estimate: EstimateForm) {
  if (estimate.inventory?.length) return;
  if (isHouseholdPacking(estimate) && estimate.looseItemStatus) {
    writePackingAnswer(estimate, 'largeItemStatus', '나중에 확인');
    return;
  }
  delete estimate.largeItemStatus;
  estimate.inventoryDeferred = true;
}

export function writeCargoNote(estimate: Pick<EstimateForm, 'size' | 'cargo'>, value: string) {
  if (estimate.size === truck) estimate.cargo = value.trim();
}

export function reconcileInventoryAnswer(estimate: EstimateForm) {
  if (hasInventoryAnswer(estimate)) delete estimate.inventoryDeferred;
}

export function writeBoxCount(estimate: EstimateForm, count?: number) {
  if (estimate.looseItemStatus === '있어요' && count && Number.isSafeInteger(count) && count > 0)
    estimate.looseBoxCount = count;
  else delete estimate.looseBoxCount;
}

// Preview, editing and an optional mirrored callback share the same commit
// rules. A blank after clearing an observation must not revive its old total.
export function applyPackingAnswers(target: EstimateForm, source: EstimateForm) {
  if (!isHouseholdPacking(source) || !isHouseholdPacking(target)) return;
  if (source.largeItemStatus) target.largeItemStatus = source.largeItemStatus;
  if (source.looseBreakdown) {
    recordBreakdown(target, source.looseBreakdown);
  } else if (source.looseItemStatus) {
    writePackingAnswer(target, 'looseItemStatus', source.looseItemStatus);
    writeBoxCount(target, source.looseBoxCount);
  } else {
    delete target.looseItemStatus;
    delete target.looseBreakdown;
    delete target.looseBoxCount;
  }
}

export const looseItemQuestion = '옷·책·주방용품처럼 박스에 담을 잔짐이 있나요?';

export function nextPackingQuestion(
  estimate: EstimateForm,
  { offeredLarge = false, includeEmptyList = false } = {},
): PackingAnswerField | null {
  if (!isHouseholdPacking(estimate) || (!includeEmptyList && !estimate.inventory?.length)) return null;
  if (!offeredLarge && needsLargeItemReminder(estimate)) return 'largeItemStatus';
  return estimate.looseItemStatus ? null : 'looseItemStatus';
}

// Keep explicit answers and deferrals. Editing a service at review only
// opens questions that have become relevant and were never answered.
export function inventoryAfterServiceEdit(previous: EstimateForm, next: EstimateForm) {
  if (!asksHouseholdInventory(next) || next.inventoryDeferred) return null;
  if (readSelection(previous).packing === readSelection(next).packing) return null;
  if (!next.inventory?.length && !next.cargo && !activeLargeItemStatus(next)) return 'cargo';
  if (isHouseholdPacking(next)) return nextPackingQuestion(next, { includeEmptyList: true });
  return null;
}

export const noLargeItems = '큰 짐은 없어요';

export function packingAnswerLabel(field: PackingAnswerField, value: string, estimate?: Pick<EstimateForm, 'inventory'>) {
  if (field !== 'largeItemStatus') return value;
  if (estimate && !estimate.inventory?.length && value === '나중에 확인') return '큰 짐 미정';
  if (value !== '목록이 전부예요') return value;
  return estimate && !estimate.inventory?.length ? noLargeItems : '큰 짐은 이게 전부예요';
}

export function packingReply(field: PackingAnswerField, value: string) {
  if (value === '나중에 확인') return '나중에 확인할게요';
  return packingAnswerLabel(field, value);
}

// The wire contract only accepts a positive count. An explicit zero is a
// negative answer, whereas clearing a field leaves the quantity undecided.
export function answerBoxCount(estimate: EstimateForm, count?: number) {
  writePackingAnswer(estimate, 'looseItemStatus', count === 0 ? '없어요' : '있어요');
  writeBoxCount(estimate, count);
}

export function boxCountValue(estimate: EstimateForm) {
  return estimate.looseItemStatus === '없어요' ? 0 : estimate.looseBoxCount;
}

export function looseQuantityQuestion(estimate: EstimateForm) {
  return estimate.inventory?.some(item => item.name === '상자')
    ? '담은 상자 외에 잔짐은 몇 박스쯤 될까요?'
    : '잔짐은 몇 박스쯤 될까요?';
}

export function looseReplyLabel(value: string, count?: number) {
  if (value === '있어요') return count ? '약 ' + count + '박스' : '있지만 수량은 몰라요';
  return packingReply('looseItemStatus', value);
}
