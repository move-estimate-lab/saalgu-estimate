const slots = {
  legacy: { session: 'progressDraft', recent: 'saalgu.recent.1' },
  chat: { session: 'progressDraft.chat', recent: 'saalgu.recent.1.chat' },
};

// Both earlier entry points can have a real draft. Resume one in place so
// saving, clearing or submitting it never overwrites the other draft.
function defaultSlot() {
  if (typeof window === 'undefined') return slots.chat;
  function read(key: string, session = false) {
    try {
      return JSON.parse((session ? sessionStorage : localStorage).getItem(key) || 'null');
    } catch {
      return null;
    }
  }
  // Old tabs may still point to an earlier storage key. Keep the running tab or
  // most recent draft, independent of any presentation parameter in a bookmark.
  const candidates = [slots.chat, slots.legacy].map(keys => {
    const session = read(keys.session, true);
    const recent = read(keys.recent);
    return {
      keys,
      currentVisit: Boolean(history.state?.run && history.state.run === session?.run),
      inTab: Boolean(session?.d?.size),
      savedAt: recent?.data?.size && Number.isFinite(recent.at) ? recent.at : 0,
    };
  });
  candidates.sort((a,b) => Number(b.currentVisit) - Number(a.currentVisit) ||
    Number(b.inTab) - Number(a.inTab) || b.savedAt - a.savedAt);
  return candidates[0].keys;
}

export const draftSlot = defaultSlot();
