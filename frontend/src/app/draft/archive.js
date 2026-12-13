import { actionErrorMessage } from '../../shared/model/action-error';
import { recentDraft } from '../../features/draft/drafts';
import { archiveDraft } from '../../features/draft/plan-library';
import { error } from '../../features/shell/controller/field-feedback';

// Archiving precedes any change to the active estimate or browser history.
// Restoring from the library keeps its own dialog for reporting failures.
export function archiveCurrentEstimate() {
  const recent = recentDraft();
  if (recent) archiveDraft(recent);
}

export function archiveBeforeRestart() {
  try {
    archiveCurrentEstimate();
    return true;
  } catch (err) {
    error(actionErrorMessage(err, '기존 견적을 저장하지 못했어요.'));
    return false;
  }
}
