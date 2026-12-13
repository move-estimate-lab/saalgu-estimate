// Preserve historical prices while treating reordered object keys as the same draft.
function stableKey(value) {
  return JSON.stringify(value, (_, value) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, value[key]]),
    );
  });
}

function activeConditions(data) {
  if (!data) return data;
  const { calendarPeriodDraft, ...conditions } = data;
  if (conditions.date) delete conditions.period;
  // The picker materializes [] even when its only edit was a box count.
  // Explicit none, deferred and missing live in separate answer fields.
  if (Array.isArray(conditions.inventory) && conditions.inventory.length === 0) delete conditions.inventory;
  return conditions;
}

export function savedPlanKey({ data, price, resume = undefined, inactive = undefined }) {
  // The public estimate can be identical while switching back to another
  // service restores different answers. Only local storage uses this key.
  const retained = inactive && Object.keys(inactive).length ? inactive : undefined;
  if (!price) return stableKey([activeConditions(data), price, resume, retained]);
  // Stop identifiers clarify the same lines on older devices. New metadata
  // alone must not duplicate a saved estimate or mark it as unsaved.
  const { quotedOn, pendingCarryStops, ...pricing } = price;
  if (Array.isArray(pricing.lines)) {
    pricing.lines = pricing.lines.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      const { kind, stop, ...line } = entry;
      return line;
    });
  }
  return stableKey([activeConditions(data), pricing, resume, retained]);
}

export function samePlanConditions(previous, current) {
  return stableKey(activeConditions(previous)) === stableKey(activeConditions(current));
}

export function findSavedPlan(plans, snapshot) {
  const key = savedPlanKey(snapshot);
  return plans.find((plan) => savedPlanKey(plan) === key);
}

export function uniqueSavedPlans(records) {
  const seen = new Set();
  if (!Array.isArray(records)) return [];
  return records.filter((plan) => {
    if (!plan?.data?.size || !plan?.id) return false;
    const key = savedPlanKey(plan);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// Group only for the device library. Neither the extra answers nor the
// version label belong to a comparison, export or intake payload.
export function savedVersions(plans) {
  const groups = new Map();
  const versions = plans.map((plan) => {
    const { data, price, resume } = plan;
    const key = savedPlanKey({ data, price, resume });
    const group = groups.get(key) ?? [];
    groups.set(key, group);
    const entry = { plan, version: 0 };
    group.push(entry);
    return entry;
  });
  for (const group of groups.values()) {
    if (group.length > 1)
      group.forEach((entry, index) => {
        entry.version = group.length - index;
      });
  }
  return versions;
}
