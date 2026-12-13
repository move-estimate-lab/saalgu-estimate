const packingScopes = new Set(['포장이사', '반포장이사', '일반이사', '단순 운송']);

export function isPackingScope(scope) {
  return packingScopes.has(scope);
}

// Absence means this question has not been answered yet.
export function deferredScope(record) {
  return record.type === '상담 후 결정' || record.type === '미정';
}

export function hasStorage(record) {
  return record.type === '보관이사';
}

// Saved estimates use a legacy service discriminator. Keep that wire contract at this boundary.
export function readSelection(record) {
  const storage = hasStorage(record);
  const scope = storage ? record.storagePacking : record.type;
  return {storage, packing:isPackingScope(scope) ? scope : undefined};
}
