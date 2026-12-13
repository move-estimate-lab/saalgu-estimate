import type { CargoItem } from '../../../entities/inventory/model/document';

type Change = { current?: CargoItem; saved?: CargoItem };

function quantities(items: readonly CargoItem[]) {
  const byItem = new Map<string, CargoItem>();
  for (const item of items) {
    const key = JSON.stringify([item.name, item.specification, item.notes]);
    byItem.set(key, { ...item, count: (byItem.get(key)?.count ?? 0) + Number(item.count) });
  }
  return byItem;
}

// The same family can appear several times. Only connect two edited variants
// when each has exactly one counterpart. Never guess which washer was replaced.
function uniqueMatches(items: Set<CargoItem>, key: (item: CargoItem) => string) {
  const unique = new Map<string, CargoItem | null>();
  for (const item of items) {
    const id = key(item);
    unique.set(id, unique.has(id) ? null : item);
  }
  return unique;
}

export function compareCargo(current: readonly CargoItem[], saved: readonly CargoItem[]) {
  const left = quantities(current);
  const right = quantities(saved);
  const common: CargoItem[] = [];
  const changes: Change[] = [];
  const added = new Set<CargoItem>();
  const removed = new Set<CargoItem>();
  for (const [key, item] of left) {
    const previous = right.get(key);
    if (!previous) added.add(item);
    else if (item.count === previous.count) common.push(item);
    else changes.push({ current: item, saved: previous });
  }
  for (const [key, item] of right) if (!left.has(key)) removed.add(item);

  function pairBy(key: (item: CargoItem) => string) {
    const candidates = uniqueMatches(removed, key);
    for (const [id, item] of uniqueMatches(added, key)) {
      const previous = candidates.get(id);
      if (!item || !previous) continue;
      changes.push({ current: item, saved: previous });
      added.delete(item);
      removed.delete(previous);
    }
  }
  pairBy((item) => JSON.stringify([item.name, item.specification]));
  pairBy((item) => item.name);
  for (const item of added) changes.push({ current: item });
  for (const item of removed) changes.push({ saved: item });
  return { common, changes };
}
