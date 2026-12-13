import { createIdentifier } from '../../shared/browser/identifier';
// A one-use link has already been consumed by the time the recipient chooses to save.
const pendingImportKey = 'saalgu.pendingImport';

function readPendingImport() {
  try {
    const pending = JSON.parse(sessionStorage.getItem(pendingImportKey));
    if (pending?.expires > Date.now()) return pending;
    sessionStorage.removeItem(pendingImportKey);
  } catch {
    // Browsers with restricted storage can still open the copy in memory.
  }
  return null;
}

function stageImport(data) {
  const pending = {
    id: createIdentifier(),
    expires: Date.now() + 30 * 60 * 1000,
    data,
  };
  try {
    sessionStorage.setItem(pendingImportKey, JSON.stringify(pending));
    history.replaceState(
      {
        pendingImport: pending.id,
      },
      '',
      location.pathname,
    );
    return pending;
  } catch {
    return null;
  }
}

function clearPendingImport(id) {
  if (id && readPendingImport()?.id === id) sessionStorage.removeItem(pendingImportKey);
}

export { readPendingImport, stageImport, clearPendingImport };
