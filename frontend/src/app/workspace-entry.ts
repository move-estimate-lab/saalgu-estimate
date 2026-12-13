import { ActionError, actionErrorMessage } from '../shared/model/action-error';
import { staffAction, loginStaff, setStaffKey } from '../features/staff/controller/workspace';
import { sharedAction, unlockShared } from '../features/library/controller/open-shared';
import { staffCredential } from '../features/staff/storage/credential';
import { specialPage, staffPage, readWorkspaceRoute } from '../features/shell/workspace/route';
import { accessError } from '../features/shell/workspace/host';

export function specialAction(action: string, value: string) {
  return staffPage ? staffAction(action, value) : sharedAction(action);
}
export function prepareStaffWorkspace() {
  const fragment = readWorkspaceRoute();
  setStaffKey(staffPage ? fragment || staffCredential.read() : "");
  document.addEventListener('submit', async (event) => {
    const form = event.target;
    if (!specialPage || !(form instanceof HTMLFormElement)) return;
    event.preventDefault();
    try {
      if (staffPage && form.id === 'staffLogin') await loginStaff(form);
      else if (!staffPage && form.id === 'unlock') await unlockShared(form);
    } catch (error) {
      if (!form.isConnected) return;
      const fallback = staffPage ? '목록을 열지 못했어요.' : '견적을 열지 못했어요.';
      accessError(actionErrorMessage(error, fallback), { invalid: error instanceof ActionError });
    }
  });
}
