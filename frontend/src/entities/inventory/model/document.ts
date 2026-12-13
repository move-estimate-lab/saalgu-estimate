import { itemCatalog, needsHandlingQuote } from '@move-estimate-lab/quote-domain';
import type { InventoryItem, InventoryTarget } from './types';
import { itemLabel, itemWorkRequests } from './summary';

// A custom label can contain an explicit remark. Keep unmarked free text intact.
export function documentCargoItem(item: InventoryItem) {
  const full = itemLabel(item);
  const [label, ...remarks] = item.name === '기타'
    ? full.split(/(?:\s+·\s+|\n)비고\s*[:：]\s*/)
    : [full];
  const variant = itemCatalog.selected(item);
  const type = variant && itemCatalog.typeOf(variant.name);
  const variantDetail = type && label.startsWith(type + '(') && label.endsWith(')')
    ? label.slice(type.length + 1, -1)
    : '';
  const [name, ...details] = variantDetail ? [type, variantDetail] : label.split(' · ');
  if (item.sizeOnly) details.push(item.sizeOnly, '종류 미정');
  else if (item.specUnknown || item.sizeUnspecified) details.push('규격 미정');
  return {
    name, specification: details.join(' · '), count: item.count,
    notes: [...remarks.filter(Boolean), ...itemWorkRequests(item), ...(needsHandlingQuote(item) ? ['별도 견적'] : [])],
  };
}

export type CargoItem = ReturnType<typeof documentCargoItem>;

export function cargoItems(estimate: InventoryTarget) {
  return (estimate.inventory || []).map(documentCargoItem);
}
