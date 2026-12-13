import { createIdentifier } from '../shared/browser/identifier';
import { staffSession } from './staff-session';
import { caseHeader } from '../features/staff/adapter/active-record';
import { staffCredential } from '../features/staff/storage/credential';
import { staffRequests } from '../features/staff/query/requests';
import { staffEstimateUrl } from '../features/staff/model/estimate-route';
import { estimateDraft } from '../features/estimate/model/draft';
import { stage } from '../features/navigation/model/stages';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { editorRequestId } from '../features/shell/workspace/route';
import { draw } from './render';
import { begin } from './page-history';
import { migrate } from '../features/draft/migrate';
import { createCaseSession } from '../features/staff/model/case-edits';

export async function openStaffEstimate() {
  const key = staffCredential.read();
  if (!key) return location.replace('?staff');
  const host = document.querySelector<HTMLElement>('#app');
  host.dataset.estimateWorkspace = 'staff';
  host.textContent = '견적을 불러오는 중…';
  try {
    const record = await staffRequests.detail(key, editorRequestId);
    const params = new URLSearchParams(location.search);
    const version = params.get('version') === 'before' ? 'before' : 'after';
    const header = caseHeader({ owner: { key, id: editorRequestId }, record, version });
    if (params.has('edit'))
      history.replaceState(history.state, '', staffEstimateUrl(editorRequestId, header.viewVersion));
    const session = createCaseSession({ header, detail: record, initialize: migrate });
    staffSession.current = session;
    estimateDraft.replace(session.estimate);
    questionFlow.step = stage.review;
    pageHistory.pages = {};
    pageHistory.run = createIdentifier();
    begin();
    draw();
  } catch {
    host.textContent = '이 견적을 열 수 없어요. ';
    const link = document.createElement('a');
    link.href = '?staff';
    link.textContent = '상담 목록으로';
    host.append(link);
  }
}
