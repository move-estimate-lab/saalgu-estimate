import type { EstimateForm } from '../../estimate/model/form';
import { activeLargeItemStatus, noLargeItems, packingAnswers } from './packing-check';
import { specificationLabel } from './catalog-display';
import type { InventoryItem, InventoryTarget } from './types';
import { handlingFee, itemCatalog, itemWork, needsHandlingQuote } from '@move-estimate-lab/quote-domain';

function itemLabel(item: InventoryItem) {
  const name = item.description ? item.name + '(' + item.description + ')' : item.name;
  const roughType = item.description && itemCatalog.describe(item.name)?.sections.has(item.description);
  const label: string = (item.name === '기타' && item.description) || itemCatalog.selected(item)?.name ||
    (roughType && item.description?.includes(item.name) ? item.description : name);
  return specificationLabel.full(item.name, label);
}
export function requestedWorkCheck(items?: readonly InventoryItem[]) {
  const { byStop } = itemWork.labels(items, 'requested');
  return byStop ? byStop + ' 가능 여부와 비용' : undefined;
}

export function pendingWorkLabel(item: InventoryItem) {
  const { label } = itemWork.labels([item], 'unconfirmed');
  return label ? itemLabel(item) + ' ' + label + ' 여부' : undefined;
}

function itemWorkRequests(item: InventoryItem, audience: 'staff' | 'customer' = 'staff') {
  const { disassembly, installation } = itemWork.answers(item);
  const { install } = itemWork.capabilities(item);
  const end = itemWork.destinationWork(item);
  if (disassembly === 'none' && (!install || installation === 'none')) return ['추가 작업 없음'];
  if (disassembly === 'unsure' && (!install || installation === 'unsure')) return ['작업 미정'];
  const result: string[] = [];
  if (disassembly === 'crew') result.push(audience === 'staff' ? '기사님 분해 요청' : '분해 요청');
  if (disassembly === 'self') result.push(audience === 'staff' ? '고객 직접 분해' : '직접 분해');
  if (disassembly === 'none') result.push('분해 필요 없음');
  if (disassembly === 'unsure') result.push('분해 미정');
  if (installation === 'crew') result.push(end + ' 요청');
  if (installation === 'none') result.push(end + ' 필요 없음');
  if (installation === 'unsure') result.push(end + ' 미정');
  return result;
}
function itemSummary(item: InventoryItem) {
  const work = itemWorkRequests(item);
  return (
    itemLabel(item) +
    ' ' +
    item.count +
    '개' +
    (item.sizeOnly
      ? ' · ' + item.sizeOnly + ' · 종류 미정'
      : item.specUnknown || item.sizeUnspecified
        ? ' · 규격 미정'
        : '') +
    (work.length ? ' · ' + work.join(' · ') : '')
  );
}
function itemTotals(data: InventoryTarget) {
  const items = data.inventory || [];
  // Variants of one item are separate editable rows, but one kind of cargo.
  const totals = new Map<string, number>();
  for (const item of items) {
    const name = (item.name === '기타' && item.description) || item.name;
    totals.set(name, (totals.get(name) || 0) + Number(item.count));
  }
  return [...totals];
}

function inventoryBasis(data: InventoryTarget, limit = 1) {
  const totals = itemTotals(data);
  if (!totals.length) return '등록한 짐';
  const visible = totals.slice(0, limit).map(([name, count]) => name + ' ' + count + '개').join(' · ');
  return visible + (totals.length > limit ? ' 외 ' + (totals.length - limit) + '종' : '');
}

export function handlingBasis(data: InventoryTarget) {
  const inventory = data.inventory?.filter(item => handlingFee(item) > 0);
  return inventory?.length ? inventoryBasis({ inventory }) + ' 취급' : '큰 짐 취급';
}

// Keep the actual inventory position even when the amount summary shows
// only the exceptional items. Otherwise a check can refer to another row.
export function separateCargoRows(data: InventoryTarget) {
  return (data.inventory ?? []).flatMap((item, itemIndex) =>
    needsHandlingQuote(item) ? [{ itemIndex, label: itemLabel(item) }] : [],
  );
}
export function separateCargo(data: InventoryTarget) {
  return [...new Set(separateCargoRows(data).map(row => row.label))];
}
const itemLine = (x: InventoryTarget) => (x.inventory || []).map(itemSummary).join(', ');
export function inventoryCaption(data: InventoryTarget) {
  return (data.inventory?.length ?? 0) > 2 ? inventoryBasis(data) : itemLine(data);
}

export function inventoryReplyText(data: InventoryTarget) {
  if (data.inventory?.length) return inventoryBasis(data, 2);
  if (data.cargo?.trim() && !data.inventoryDeferred) return data.cargo.trim();
  const large = activeLargeItemStatus(data);
  if (data.inventoryDeferred || large === '나중에 확인') return '나중에 정할게요';
  if (large === '목록이 전부예요') return noLargeItems;
  return undefined;
}

// A box-only move has a meaningful answer even when there are no item rows.
export function inventoryLines(data: EstimateForm) {
  return [itemLine(data), ...packingAnswers(data)].filter(Boolean);
}

export { inventoryBasis, itemLine, itemSummary, itemLabel, itemWorkRequests };
