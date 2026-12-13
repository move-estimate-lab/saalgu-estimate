import schema from './estimate-fields.json' with { type: 'json' };

export const stopNumbers = Object.freeze([0, 1]);

// Fields are local to an estimate unless each intended audience is named.
// A permitted parent does not expose a newly added child field.
function names(group, scope) {
  return Object.keys(group).filter(key => !scope || group[key].includes(scope));
}

function fields(section, scope) {
  return Object.values(section).flatMap(group => names(group, scope));
}

function projection(scope) {
  const plan = fields(schema.plan, scope);
  const stop = fields(schema.stop, scope);
  const keys = [...plan, ...stopNumbers.flatMap(index => stop.map(key => key + index))];
  const children = Object.entries(schema.nested).flatMap(([field, group]) => {
    const targets = Object.hasOwn(schema.plan.object, field) ? [field] : stopNumbers.map(index => field + index);
    return targets.filter(key => keys.includes(key)).map(key => ({ key, keys: names(group, scope) }));
  });
  return { keys: Object.freeze(keys), children, item: fields(schema.item, scope) };
}

export function pickFields(record, keys) {
  return Object.fromEntries(keys.filter(key => record[key] != null).map(key => [key, record[key]]));
}

function project(record, contract) {
  const data = pickFields(record, contract.keys);
  for (const { key, keys } of contract.children) if (data[key]) data[key] = pickFields(data[key], keys);
  if (Array.isArray(data.inventory)) data.inventory = data.inventory.map(item => pickFields(item, contract.item));
  return structuredClone(data);
}

const estimate = projection();
const dial = projection('dial');
export const estimateKeys = estimate.keys;
export const stopFields = Object.freeze(fields(schema.stop));
export const vehicleStopFields = new Set(fields(schema.stop, 'vehicle'));
export const estimateConditions = record => project(record, estimate);
export const handoffFields = record => project(record, dial);

function pricingKeys(kind) {
  return [
    ...names(schema.plan[kind] ?? {}, 'preview'),
    ...names(schema.stop[kind] ?? {}, 'preview').flatMap(key => stopNumbers.map(index => key + index)),
  ];
}

export const quoteInputFields = {
  text: pricingKeys('text'),
  flags: pricingKeys('flag'),
  distance: names(schema.nested.distance, 'preview'),
  item: fields(schema.item, 'preview'),
};
export const previewNumbers = pricingKeys('positiveInteger');
export const previewObjects = names(schema.plan.object, 'preview');
export const previewLists = names(schema.plan.list, 'preview');
