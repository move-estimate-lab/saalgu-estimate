import {openStaffEstimate} from './staff-estimate';
import {editorRequestId} from '../features/shell/workspace/route';
import { stage } from '../features/navigation/model/stages';
import { committed } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { draftResume } from '../features/draft/resume-state';
import { readHomeEstimate } from '../features/plan/home-entry';
import { dismissHomeEstimate } from '../features/plan/home';
import { openToken, pendingImportId, staffPage } from '../features/shell/workspace/route';
import { loadStaff } from '../features/staff/controller/workspace';
import { openShared, resumeImport } from '../features/library/controller/open-shared';
import { watchDialExpiry } from '../features/consultation/controller/dial-expiry';
import { restorePlan } from './draft/restore';
import { savedPlans } from '../features/draft/plan-library';
import { recentStorage } from '../features/draft/recent-storage';
import { begin } from './page-history';
import { draw } from './render';
import { restoreToolPanel } from './tool-panels';
import { modal } from '../features/shell/workspace/host-elements';
export function openInitialScreen({ restore, renderSheet }) {
  if (!staffPage) watchDialExpiry(() => {
    if (questionFlow.sheet === 'dial' && modal.open && modal.dataset.transition !== 'exit') renderSheet('dial');
  });
  if (committed.size && readHomeEstimate(location.search)) dismissHomeEstimate();
  if (editorRequestId) void openStaffEstimate();
  else if (staffPage) loadStaff();
  else if (openToken) openShared();
  else if (pendingImportId) resumeImport();
  else if (new URLSearchParams(location.search).has('import')) {
    const item = savedPlans().find((v) => v.id === new URLSearchParams(location.search).get('import'));
    history.replaceState(null, '', '/');
    if (item) restorePlan(item);
    else {
      begin();
      draw();
    }
  } else if (
    pageHistory.id &&
    pageHistory.pages[pageHistory.id] &&
    performance.getEntriesByType('navigation')[0]?.type !== 'navigate'
  ) {
    const pending = draftResume.position?.pendingItems;
    restore(pageHistory.id);
    if (history.state?.tools) restoreToolPanel(history.state, pending);
  } else {
    draftResume.choosingDraft = !!(committed.size || recentStorage.read()?.data?.size);
    if (draftResume.choosingDraft) {
      questionFlow.step = stage.size;
      draftResume.paused = false;
    }
    begin();
    draw();
  }
}
