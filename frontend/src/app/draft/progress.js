import { currentConversation } from '../navigation/current-conversation';
import { committed } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { pageHistory } from '../../features/navigation/model/history-state';
import { servicesState } from '../../features/navigation/model/question-state';
import { vanFlowState } from '../../features/navigation/model/van-position';
import { stage, stageBefore } from '../../features/navigation/model/stages';
import { showingTrip } from '../../features/navigation/current-trip';
import { specialPage } from '../../features/shell/workspace/route';
import { livePosition } from '../../features/draft/adapter/conversation-position';
import { deviceDraft } from '../../features/draft/adapter/device-draft';
import { recentStorage } from '../../features/draft/recent-storage';
import { draftResume } from '../../features/draft/resume-state';

function snapshot() {
  return deviceDraft.recent({ run: pageHistory.run, source: committed, position: draftResume.position });
}

// A reload reestablishes this tab's checkpoint without claiming the most
// recent answers from another tab.
export function restoreProgress() {
  if (committed.size && draftResume.position && !specialPage) recentStorage.restoreSession(snapshot());
}

export function rememberProgress() {
  if (
    !stageBefore(stage.size, questionFlow.step) ||
    questionFlow.step === stage.receipt ||
    !committed.size ||
    specialPage
  )
    return;
  draftResume.position = livePosition({
    flow: questionFlow,
    van: vanFlowState,
    services: servicesState,
    visit: pageHistory.pages[pageHistory.id],
    question: currentConversation().progress,
    trip: showingTrip(),
    estimate: committed,
    previous: draftResume.position,
  });
  return recentStorage.write(snapshot());
}
