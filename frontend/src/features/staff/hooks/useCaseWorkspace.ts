import { reviewRows } from '../adapter/review-checks';
import { useSyncExternalStore } from 'react';
import { caseEstimateCard } from '../adapter/active-record';
import type { CaseSession } from '../model/case-edits';
import { followUpChecklist } from '../services/follow-up-checklist';

export function useCaseWorkspace(session: CaseSession) {
  const { changes, estimate, header: record } = session;
  useSyncExternalStore(changes.subscribe, changes.version, changes.version);
  const { estimate: versions, review } = session.current;
  return {
    panel: session.panel,
    checklist: reviewRows(followUpChecklist(versions.current, review.checked, review.obsolete)),
    notes: record.viewVersion === 'before' ? [] : Object.entries(versions.notes),
    card: caseEstimateCard(estimate),
  };
}
