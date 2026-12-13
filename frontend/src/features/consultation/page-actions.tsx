import { focusPoint } from '../../shared/browser/focus';
import { d } from '../estimate/model/draft';
import { pageHistory } from '../navigation/model/history-state';
import { consultationDraft } from './model/active-draft';
import { modal } from '../shell/workspace/host-elements';
import { btn } from '../shell/ui/base';
import { fieldIssue, error } from '../shell/controller/field-feedback';
import { updateDialTicket, refreshDialReceipt } from './handoff';
import { panelTransition } from '../../shared/panels/panel-transition';
import { confirmChange } from '../shell/controller/change-confirmation';
import { panelLayout } from '../shell/panel-layout';
import { resolveConsultation } from './consultation-draft';
function createConsultationActions({ handoffSource, openSheet, renderSheet, resumeCall, save, submit }) {
  async function changeSharing(button: HTMLButtonElement, action: 'issue' | 'revoke') {
    const visit = pageHistory.id;
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      await updateDialTicket(action, handoffSource());
    } catch {
      await refreshDialReceipt().catch(() => {});
      if (visit === pageHistory.id && modal.open && button.isConnected)
        error(action === 'revoke' ? '폐기 여부를 확인하지 못했어요. 다시 시도해 주세요.' : '발급 여부를 확인하지 못했어요. 다시 시도해 주세요.');
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }
  function openRequestSheet({ action }) {
    return openSheet(action);
  }
  return {
    quickDial() {
      return openSheet('dial');
    },
    dial: openRequestSheet,
    exit: openRequestSheet,
    shareDial({ button }) {
      if (!document.querySelector<HTMLInputElement>('#shareDial').checked) {
        document.querySelector<HTMLInputElement>('#shareDial').focus();
        return fieldIssue('#shareDial', '공유할 내용을 확인하고 동의해 주세요.');
      }
      return changeSharing(button, 'issue');
    },
    revoke({ button }) {
      return changeSharing(button, 'revoke');
    },
    simulateDial({ button }) {
      panelTransition.change(modal, 'dial', {
        force: true,
      });
      panelLayout.mountFrame(modal, {
        kind: 'sheet',
        title: '전화 상담',
        content: <p>작성한 이사 정보는 공유하지 않았어요.<br />체험 화면에서는 실제로 전화가 연결되지 않아요.</p>,
        footer: btn('back', '작성하던 화면으로', 'go', "primary"),
      });
      focusPoint(modal.querySelector('#sheetTitle'));
      return;
    },
    call({ action }) {
      return openSheet(action);
    },
    resolveCall({ button }) {
      resolveConsultation(
        consultationDraft.session,
        d,
        Number(button.dataset.index),
        button.dataset.use === 'current',
      );
      save();
      renderSheet('call');
      return;
    },
    async discardCall() {
      if (
        !(await confirmChange(
          '전화 요청 내용을 지울까요?',
          '전화 요청에만 적은 내용이 지워져요. 작성 중인 견적은 그대로 남아요.',
          '요청 내용 지우기',
        ))
      )
        return;
      consultationDraft.session = null;
      for (const key of Object.keys(pageHistory.pages)) delete pageHistory.pages[key].callbackRequests;
      resumeCall();
      save();
      renderSheet('call');
      return;
    },
    request() {
      return submit(true);
    },
  };
}
export { createConsultationActions };
