import { unknown, itemCatalog } from '@move-estimate-lab/quote-domain';

// Only include fields disclosed in the family sharing screen. The rough date is free text.
function sharedSizeLabel(data) {
  if (data.size !== unknown) return data.size || '';
  if (!data.inventory?.length) return '평수 미정';
  // Share only catalog labels and counts. Free descriptions may contain private details.
  const items = data.inventory.map(
    (item) =>
      (itemCatalog.families.has(item.name) ? item.name : '기타') +
      ' ' +
      Number(item.count) +
      '개',
  );
  return '평수 미정 · ' + items.join(', ') + '만 반영';
}

export { sharedSizeLabel };
