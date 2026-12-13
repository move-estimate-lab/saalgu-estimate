// A separate notification channel for each mutable draft. The snapshot is
// stable between writes and works with useSyncExternalStore.
export function createDraftChanges() {
  const listeners = new Set<() => void>();
  let revision = 0;
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    version: () => revision,
    publish() {
      revision++;
      for (const listener of listeners) listener();
    },
  };
}
