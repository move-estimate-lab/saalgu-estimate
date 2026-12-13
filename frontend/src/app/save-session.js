import {staffPage} from '../features/shell/workspace/route';
import { committed } from '../features/estimate/model/draft';
import { pageHistory } from '../features/navigation/model/history-state';
import { draftResume } from '../features/draft/resume-state';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { receiptAccess } from '../features/receipt/model/access';
import { writeSession } from '../features/draft/session-storage';

export function saveSession() {
  if (staffPage) return;
  writeSession({
    d: committed,
    run: pageHistory.run,
    pages: pageHistory.pages,
    paused: draftResume.paused,
    consultation: consultationDraft.session,
    correction: receiptAccess.owner,
    resumePosition: draftResume.position,
  });
}
