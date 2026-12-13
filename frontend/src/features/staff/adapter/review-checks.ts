import type { followUpChecklist } from '../services/follow-up-checklist';

export type ReviewRow = {
  id: string;
  label: string;
  checked: boolean;
  storedKey: string;
};

export function reviewRows({ markers, groups }: ReturnType<typeof followUpChecklist>): ReviewRow[] {
  // Keep the same order when a checked subject moves between logical groups.
  const visible = new Set<string>(groups.flatMap((group) => group.items));
  const order = new Set([...markers.subjects, ...visible]);
  return Array.from(order)
    .filter((label) => visible.has(label))
    .map((label) => ({ label, ...markers.marker(label) }));
}
