import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { itemQuantity } from '../../../entities/inventory/model/quantity';
import { itemCatalog, itemWork } from '@move-estimate-lab/quote-domain';

export function inventoryHasRoom(items, additional) {
  return items.length + additional <= estimateLimits.inventory.maxItems;
}

export const inventoryLimitMessage = '짐은 최대 ' + estimateLimits.inventory.maxItems + '개 항목까지 담을 수 있어요.';

export function addManualItem(items, name, count, customName = '') {
  // Keep photo attribution and individually described miscellaneous items separate.
  const index = items.findIndex(
    (item) =>
      name !== '기타' &&
      item.name === name &&
      item.source === '직접 입력' &&
      !item.description &&
      !item.specUnknown &&
      !itemWork.hasAnswer(item) &&
      Number(item.count) + count <= itemQuantity.max,
  );
  if (index < 0 && !inventoryHasRoom(items, 1)) return null;
  if (index < 0)
    return (
      items.push({
        name,
        ...(name === '기타' && customName ? { description: customName } : {}),
        count,
        source: '직접 입력',
      }) - 1
    );
  items[index].count = Number(items[index].count) + count;
  return index;
}

export function addChosenItem(items, name, answer, count = 1) {
  const { specification, sizeOnly, sizeUnspecified } = answer;
  const index = items.findIndex(
    (item) =>
      item.name === name &&
      item.source === '직접 입력' &&
      !itemWork.hasAnswer(item) &&
      Number(item.count) + count <= itemQuantity.max &&
      Boolean(item.sizeUnspecified) === Boolean(sizeUnspecified) &&
      (item.sizeOnly || '') === (sizeOnly || '') &&
      (specification ? item.description === specification : item.specUnknown),
  );
  if (index >= 0) {
    items[index].count = Number(items[index].count) + count;
    return index;
  }
  if (!inventoryHasRoom(items, 1)) return null;
  const item = {
    name,
    count,
    source: '직접 입력',
  };
  itemCatalog.choose(item, specification, answer);
  return items.push(item) - 1;
}

export function draftQuantity(items, name) {
  return items.reduce((sum, item) => sum + (item.name === name ? Number(item.count) : 0), 0);
}
