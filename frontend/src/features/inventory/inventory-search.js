import { itemCatalog } from '@move-estimate-lab/quote-domain';
import { specificationLabel } from '../../entities/inventory/model/catalog-display';
import { optionSearch } from '../../shared/select/services/search';

export function matchingInventory(query) {
  const search = optionSearch(query);
  /** @type {{category:string; name:string; specification?:string; label?:string}[]} */
  const matches = [];
  for (const entry of itemCatalog.entries) {
    if (search.matches(entry.name)) {
      matches.push(entry);
      continue;
    }
    for (const variant of entry.variants) {
      const label = specificationLabel.detail(entry.name, variant.name);
      const text = entry.name + variant.name + label;
      if (search.matches(text))
        matches.push({
          ...entry,
          specification: variant.name,
          label,
        });
    }
  }
  return matches;
}
