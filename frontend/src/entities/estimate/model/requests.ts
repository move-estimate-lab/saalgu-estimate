export const requestOptions = ['대형 짐', '분해·조립', '폐기', '시간 제약', '도착지 추가 운반'];

type Requests = { requests?: string[]; requestNote?: string };

export const consultationRequests = {
  toggle(draft: Requests, tag: string) {
    const selected = new Set(draft.requests);
    if (selected.has(tag)) selected.delete(tag);
    else selected.add(tag);
    draft.requests = [...selected];
    return selected.has(tag);
  },
  setNote(draft: Requests, note: string) {
    draft.requestNote = note.trim();
  },
};
