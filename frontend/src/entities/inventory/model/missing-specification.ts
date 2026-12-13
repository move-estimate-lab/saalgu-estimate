import { itemCatalog } from '@move-estimate-lab/quote-domain';
import type { InventoryItem } from './types';

export function missingSpecification(item: InventoryItem): string | undefined {
  if (!(item.count > 0)) return;
  const family = itemCatalog.describe(item.name);
  if (!family || itemCatalog.selected(item)) return;
  const { sections, hasSizes, legacy } = family;
  if (item.sizeOnly) return item.name + ' 종류 (' + item.sizeOnly + ')';
  if (item.description) {
    if (item.sizeUnspecified || sections.has(item.description) || legacy.includes(item.description))
      return (item.description.includes(item.name) ? item.description : item.name + ' (' + item.description + ')') + ' 규격';
    // A free-text specification from a previous version is still a customer answer.
    return;
  }
  if (sections.size > 1 && hasSizes) return item.name + ' 종류·규격';
  return item.name + (hasSizes ? ' 규격' : ' 종류');
}
