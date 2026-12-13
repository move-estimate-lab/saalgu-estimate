import {staffEstimateUrl} from '../model/estimate-route';
import { StaffListState } from '../ui/StaffListState';
import { staffCredential } from '../storage/credential';
import { workspace } from '../model/workspace';
import { staffNavigation, startStaffNavigation } from './navigation';
import { DialDesk } from '../../consultation/ui/DialDesk';
import { RequestList } from '../ui/RequestList';
import { specialShell, accessForm, accessError } from '../../shell/workspace/host';
import { staffRequests } from '../query/requests';

function lockStaff() {
  staffNavigation?.finish();
  workspace.rows = [];
  workspace.filter = '';
  workspace.key = '';
  staffCredential.clear();
  loadStaff();
}
async function loadStaff(returnId = '') {
  if (!workspace.key)
    return accessForm({
      id: 'staffLogin',
      title: '직원 로그인',
      label: '직원 접근 키',
      attributes: {
        type: 'password', autoComplete: 'current-password',
      },
      button: '상담 목록 열기',
    });
  if (!document.querySelector('#app .staff-workspace')) specialShell(<StaffListState />, { staffView: 'list' });
  const login = document.querySelector('#staffLogin');
  const trigger = login?.querySelector('button') || document.querySelector('[data-tool=staffList]');
  if (staffNavigation && staffNavigation.trigger === trigger) return;
  const request = startStaffNavigation(trigger, '불러오는 중…');
  if (login) login.querySelector('input').readOnly = true;
  try {
    const rows = await staffRequests.list(workspace.key);
    if (staffNavigation !== request) return;
    staffCredential.save(workspace.key);
    workspace.rows = rows;
    specialShell(
      <RequestList
        requests={rows}
        initialFilter={workspace.filter}
        onFilter={(value) => {
          workspace.filter = value;
        }}
      >
        <DialDesk staffKey={workspace.key} />
      </RequestList>,
      { returnId, staffView: 'list' },
    );
  } catch (error) {
    if (staffNavigation !== request) return;
    if (error.status === 403) {
      if (login) {
        workspace.key = '';
        staffCredential.clear();
      } else lockStaff();
      accessError('직원 접근 키를 확인해 주세요.');
    } else if (login) {
      accessError('목록을 열지 못했어요.', { invalid: false });
    } else {
      specialShell(<StaffListState failed />, {
        staffView: 'list',
      });
    }
  } finally {
    if (login) login.querySelector('input').readOnly = false;
    request.finish();
  }
}
async function staffAction(action, value) {
  if (action === 'staffDetail') return location.assign(staffEstimateUrl(value));
  if (action === 'staffList') return loadStaff();
  if (action === 'logout') lockStaff();
}
export function setStaffKey(key: string) {
  workspace.key = key;
}
export async function loginStaff(form: HTMLFormElement) {
  if (staffNavigation) return;
  workspace.key = form.querySelector('input').value;
  await loadStaff();
}
export { staffAction, loadStaff };
