import { importPrompt, importExpired, familyEstimate } from '../ui/SharedEstimate';
import { readSharedEstimate } from '../query/open';
import { clearPendingImport, readPendingImport, stageImport } from '../../draft/pending-import';
import { savePlan } from '../../draft/plan-library';
import { accessForm, specialShell } from '../../shell/workspace/host';
import { openToken, pendingImportId } from '../../shell/workspace/route';
import { hint } from '../../../shared/ui/actions';
import { confirmChange } from '../../shell/controller/change-confirmation';
let sharedCopy = null;
// The server consumes the link at unlock. Keep the unlocked draft in this tab until import.
function showImport(pending) {
  specialShell(importPrompt(pending));
  if (pending) setTimeout(() => expireImport(pending.id), Math.max(0, pending.expires - Date.now()));
}
function expireImport(id) {
  clearPendingImport(id);
  sharedCopy = null;
  specialShell(importExpired());
}
function resumeImport() {
  const pendingAtLoad = readPendingImport();
  if (pendingAtLoad?.id !== pendingImportId) return expireImport(pendingImportId);
  sharedCopy = pendingAtLoad.data;
  showImport(pendingAtLoad);
}
function openShared() {
  accessForm({
    id: 'unlock',
    title: '공유받은 견적',
    label: '접근 번호 6자리',
    attributes: {
      inputMode: 'numeric',
      pattern: '[0-9]{6}',
      maxLength: 6,
      autoComplete: 'one-time-code',
    },
    button: '견적 열기',
  });
}
export async function sharedAction(action) {
  if (action === 'import') {
    if (!sharedCopy) return;
    const id = history.state?.pendingImport;
    if (id && readPendingImport()?.id !== id) return expireImport(id);
    const entry = savePlan(sharedCopy);
    clearPendingImport(history.state?.pendingImport);
    location.replace('/?import=' + entry.id);
  }
  if (action === 'discardImport') {
    if (
      !(await confirmChange(
        '저장하지 않고 닫을까요?',
        '한 번만 열 수 있는 링크예요. 닫으면 이 견적을 다시 열 수 없어요.',
        '저장 없이 닫기',
      ))
    )
      return;
    clearPendingImport(history.state?.pendingImport);
    location.replace('/');
  }
}
export async function unlockShared(form: HTMLFormElement) {
  const submit = form.querySelector('button');
  if (submit.disabled) return;
  submit.disabled = true;
  const input = form.querySelector('input');
  input.readOnly = true;
  const result = await readSharedEstimate(openToken, input.value).finally(() => {
    input.readOnly = false;
    submit.disabled = false;
  });
  if (!form.isConnected) return;
  if (result.kind === 'family') {
    const x = result.data;
    specialShell(familyEstimate(x));
  } else {
    sharedCopy = result.data;
    showImport(stageImport(sharedCopy));
  }
}
export { openShared, resumeImport };
