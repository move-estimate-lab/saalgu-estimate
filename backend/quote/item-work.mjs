import { itemCatalog } from './inventory.mjs';

/** @typedef {import('./estimate-record.mjs').InventoryItem} InventoryItem */

/** @param {InventoryItem} item */
function destinationWork(item) {
  return itemCatalog.describe(item.name)?.category === '가구' ? '조립' : '설치';
}

// Old estimates have one explicit answer for the whole item. Missing fields
// on new estimates are unanswered, never an implicit request at the other end.
/** @param {InventoryItem} item */
function answers(item) {
  return /** @type {const} */ ({
    disassembly: item.disassemble
      ? 'crew'
      : item.selfDisassembly
        ? 'self'
        : (item.disassemblyStatus ?? item.workStatus),
    installation: item.install ? 'crew' : (item.installationStatus ?? item.workStatus),
  });
}

/** @param {InventoryItem} item */
function hasAnswer(item) {
  const { disassembly, installation } = answers(item);
  return Boolean(disassembly || installation);
}

// A partially known size can retain an existing choice, but should not
// introduce work that no matching variant supports.
/** @param {InventoryItem} item */
function capabilities(item) {
  const possible = itemCatalog.possibleWork(item);
  const eligible = Boolean(itemCatalog.selected(item)) || hasAnswer(item);
  return {
    disassembly: eligible && possible.canDisassemble,
    install: eligible && possible.canInstall,
  };
}

function included(scope, answer) {
  if (scope === 'available') return true;
  if (scope === 'requested') return answer === 'crew';
  if (scope === 'unconfirmed') return answer === 'unsure';
  return answer === 'crew' || answer === 'unsure';
}

// One surcharge category can cover different work at the two stops.
/**
 * @param {readonly InventoryItem[] | undefined} items
 * @param {'available' | 'requested' | 'unconfirmed' | 'excluded'} scope
 */
function labels(items, scope) {
  let origin = '';
  const tasks = new Set();
  for (const item of items || []) {
    const available = capabilities(item);
    const selected = answers(item);
    if (available.disassembly && included(scope, selected.disassembly)) origin = '분해';
    if (available.install && included(scope, selected.installation)) tasks.add(destinationWork(item));
  }
  const destination = [...tasks].sort().join('·');
  const stops = [origin && '출발지 ' + origin, destination && '도착지 ' + destination].filter(Boolean);
  return {
    origin,
    destination,
    label: [origin, destination].filter(Boolean).join('·'),
    byStop: stops.join(' · '),
  };
}

/** @param {InventoryItem[]} items */
function feeNotice(items) {
  const requested = labels(items, 'requested').byStop;
  const pending = labels(items, 'unconfirmed').byStop;
  if (requested || pending) {
    return [requested && requested + ' 비용', pending && pending + ' 필요 여부와 비용'].filter(Boolean).join(', ');
  }
  // A saved request can outlive its variant in the catalog. It still needs
  // a check, even when we can no longer offer the matching control.
  if (
    items.some((item) => {
      const { disassembly, installation } = answers(item);
      return [disassembly, installation].some((answer) => answer === 'crew' || answer === 'unsure');
    })
  )
    return '추가 작업 가능 여부와 비용';
}

export const itemWork = { answers, hasAnswer, capabilities, destinationWork, labels, feeNotice };
