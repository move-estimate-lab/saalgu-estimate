import { floorValid } from './conditions.mjs';
import { prepareEstimate } from './prepare.mjs';
import { pickFields, previewNumbers, previewLists, previewObjects, quoteInputFields, stopNumbers } from './record-projection.mjs';

function pricedItem(item) {
  const row = pickFields(item, quoteInputFields.item);
  if (item.name === '기타') delete row.description;
  for (const key of Object.keys(row)) if (row[key] === false || row[key] === '') delete row[key];
  return row;
}

// Pricing needs evidence of a non-standard request, never the free text.
export function quoteConditions(input) {
  const data = prepareEstimate(input);
  const result = {};
  for (const key of quoteInputFields.text) if (data[key] != null && data[key] !== '') result[key] = data[key];
  for (const key of quoteInputFields.flags) if (data[key]) result[key] = true;
  for (const key of previewNumbers) if (data[key]) result[key] = data[key];
  for (const index of stopNumbers) {
    // Editing a basement can leave a partial value such as "지하".
    if (!floorValid(result['f' + index])) delete result['f' + index];
    if (data['n' + index]?.trim()) result['n' + index] = '메모 있음';
  }
  if (data.cargo || data.requestNote || data.requests?.length) result.requests = ['추가 요청'];
  if (previewObjects.includes('distance') && data.distance) {
    result.distance = pickFields(data.distance, quoteInputFields.distance);
    result.distance.regional = Boolean(data.distance.regional);
  }
  if (previewLists.includes('inventory') && data.inventory?.length) result.inventory = data.inventory.map(pricedItem);
  return result;
}
