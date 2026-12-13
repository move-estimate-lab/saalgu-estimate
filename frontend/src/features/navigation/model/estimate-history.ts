import type { EstimateForm } from '../../../entities/estimate/model/form';

type Visit = {
  parent?: string | null;
  beginsEstimate?: boolean;
  suspendedEstimate?: EstimateForm;
};

type Visits = Record<string, Visit>;

// Most pages share the live draft. A new quote or a switch between household
// and van creates a boundary. Only an inactive journey holds an extra draft.
function root(pages: Visits, id: string) {
  const seen = new Set<string>();
  let visit = pages[id];
  while (visit?.parent && !visit.beginsEstimate) {
    if (seen.has(visit.parent)) return;
    seen.add(visit.parent);
    visit = pages[visit.parent];
  }
  return visit;
}

export function suspendEstimate(pages: Visits, id: string, estimate: EstimateForm) {
  const owner = root(pages, id);
  if (owner) owner.suspendedEstimate = estimate;
}

export function resumeEstimate({
  pages,
  from,
  to,
  current,
}: {
  pages: Visits;
  from: string;
  to: string;
  current: EstimateForm;
}) {
  const owner = root(pages, to);
  if (!owner?.suspendedEstimate) return;
  const next = owner.suspendedEstimate;
  suspendEstimate(pages, from, current);
  delete owner.suspendedEstimate;
  return next;
}
