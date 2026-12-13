import { localRead, localRemove, localWrite } from '../../shared/storage/device';
import { draftSlot } from './storage-slot';

// A browser tab keeps a checkpoint of its own last input. Reading the shared
// slot never transfers ownership to that tab.
export function createRecentStorage(key) {
  let checkpoint;

  function read() {
    const draft = localRead(key, null);
    return draft?.data?.size ? draft : null;
  }

  function owned(run, saved = read()) {
    if (!run || saved?.run !== run) return null;
    // A duplicated tab may inherit the same run. Compare the saved content
    // too, including unfinished text and in-progress inventory.
    const { at, ...record } = saved;
    if (checkpoint?.run === run && checkpoint.body !== JSON.stringify(record)) return null;
    return saved;
  }

  function restoreSession(record) {
    checkpoint = { run: record.run, body: JSON.stringify(record) };
  }

  function write(record) {
    const body = JSON.stringify(record);
    // A dialog close or pagehide may replay an older snapshot. Only a change
    // made in this tab should put its answers back at the front.
    if (checkpoint?.body === body) return true;
    if (!localWrite(key, { ...record, at: Date.now() })) return false;
    checkpoint = { run: record.run, body };
    return true;
  }

  function clear(expected) {
    if (!expected || JSON.stringify(read()) !== JSON.stringify(expected)) return true;
    if (!localRemove(key)) return false;
    checkpoint = undefined;
    return true;
  }

  function savePendingItems(run, pendingItems) {
    const latest = owned(run);
    if (!latest) return;
    const { at, ...record } = latest;
    write({ ...record, pendingItems });
  }

  return { read, owned, write, restoreSession, clear, savePendingItems };
}

export const recentStorage = createRecentStorage(draftSlot.recent);
