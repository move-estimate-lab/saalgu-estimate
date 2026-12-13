import { specificationLabel } from '../../../entities/inventory/model/catalog-display';

import { orderedCatalogOptions } from '../services/catalog-options';

// All entry points use catalog values, including choices reached through
// a search result. A select is only a binding for an existing form row.
export function specificationOptions(item) {
  const catalog = orderedCatalogOptions(item);
  if (!catalog) return null;
  const { name, sizeOnly, sizeUnspecified, description } = item;
  const types = new Map();
  const groups = [];
  let currentKind = '';
  let count = 1;
  for (const { base, names } of catalog.groups) {
    const sized = names.some(value => value !== base);
    const roughOnly = sized && !names.includes(base);
    const values = roughOnly ? [base, ...names] : names;
    groups.push({ base, sized, values });
    if (values.includes(description)) currentKind = base;
    const sizes = names.filter(value => value !== base).map(value => ({
      value,
      label: specificationLabel.detail(name, value, base),
    }));
    if (sized && !roughOnly) sizes.unshift({ value: base, label: '기본형' });
    types.set(base, { name: base, sizes });
    count += values.length;
  }
  // Do not offer obsolete spellings to new users. A saved choice remains
  // editable and can survive a quantity-only change.
  if (catalog.legacy.includes(description)) {
    currentKind = description;
    types.set(description, { name: description, sizes: [] });
    groups.push({ base: '종류만 선택', sized: true, values: [description] });
  }
  return {
    name, groups, types, currentKind, currentValue: description, sizeOnly, sizeUnspecified,
    answered: Boolean(description || item.specUnknown),
    asksType: catalog.asksType,
    count,
  };
}

/** @param {HTMLSelectElement} select */
export function readSpecificationOptions(select) {
  return specificationOptions({
    name: select.dataset.itemTitle,
    description: select.value,
    sizeOnly: select.dataset.sizeOnly,
    sizeUnspecified: select.hasAttribute('data-size-unspecified'),
    specUnknown: select.hasAttribute('data-spec-unknown'),
  });
}

/** @param {HTMLSelectElement} select */
export function inventorySelectPresentation(select) {
  const name = select.dataset.itemTitle;
  if (!name) return null;
  const label = select.selectedOptions[0]?.text || '선택';
  const unknown = select.hasAttribute('data-spec-unknown');
  const step = select.hasAttribute('data-choose-type') ? '종류' : '규격';
  let display = select.value ? specificationLabel.detail(name, label) : step + (unknown ? ' 미정' : ' 선택');
  if (select.dataset.sizeOnly) display = select.dataset.sizeOnly + ' · 종류 미정';
  if (select.hasAttribute('data-size-unspecified')) display += ' · 규격 미정';
  return {
    title: name,
    value: display,
    empty: !select.value && !unknown,
  };
}
