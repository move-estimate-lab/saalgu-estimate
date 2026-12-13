import { createIdentifier } from '../shared/browser/identifier';
import { staffPage } from '../features/shell/workspace/route';
import { firstIncompleteQuestion } from '../features/navigation/services/question-completion';
import { migrate } from '../features/draft/migrate';
import { restoreProgress } from './draft/progress';
import { readSession } from '../features/draft/session-storage';
import { d, estimateDraft } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { draftResume } from '../features/draft/resume-state';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { receiptAccess } from '../features/receipt/model/access';
export function initializeEstimateSession() {
  const previous = staffPage ? {} : readSession();
  draftResume.position = previous.resumePosition;
  estimateDraft.replace(previous.d || {});
  migrate(d);
  questionFlow.step = firstIncompleteQuestion(d);
  draftResume.paused = !!previous.paused;
  pageHistory.run = previous.run || createIdentifier();
  if (previous.run) restoreProgress();
  receiptAccess.owner = previous.correction || null;
  pageHistory.pages = previous.pages || {};
  consultationDraft.session = previous.consultation || null;
  pageHistory.id = history.state?.run === pageHistory.run ? history.state.id : null;
}
