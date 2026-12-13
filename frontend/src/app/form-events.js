import { tripText } from '../entities/schedule/model/requested-time';
import { consultationRequests } from '../entities/estimate/model/requests';
import { stopForStage } from '../features/navigation/model/stages';
import { contactEditor } from './forms/contact-editor';
import { selectControl } from './forms/choice-dialog';
import { modal } from '../features/shell/workspace/host-elements';
import { focusPoint } from '../shared/browser/focus';
import { revealDialogField } from '../features/shell/controller/dialog-field';
import { revealInput } from './navigation/contact-focus';
import { d } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { updatePickupDate } from './calendar/page-controller';
import { saveSession } from './save-session';
import { authEvent } from '../features/contact/controller/verification';
import { refreshPreview } from '../features/consultation/refresh';
import { save } from './persist-estimate';
import { writeEstimateField } from './forms/estimate-answer';
import { refreshStorage } from '../features/plan/question-controller';
export function listenForFormInput({ enterFloor, applyStopInput }) {
  document.onkeydown = (e) => {
    if (e.key !== 'Enter' || e.isComposing) return;
    if (e.target.id === 'unitDetail') {
      e.preventDefault();
      modal.querySelector('[data-act=saveUnit]').click();
      return;
    }
    if (e.target.matches('[data-code]')) {
      e.preventDefault();
      e.target.closest('.verify').querySelector('[data-act=verify]').click();
      return;
    }
    if (e.target.dataset.person === 'name') {
      e.preventDefault();
      const phone = (modal.open ? modal : document.querySelector('#app')).querySelector('[data-person=phone]');
      if (phone) {
        focusPoint(phone);
        if (modal.open) revealDialogField(phone);
        else revealInput(phone);
      }
      return;
    }
    if (e.target.hasAttribute('data-unit-address')) {
      e.preventDefault();
      const saveStop = document.querySelector('.dock-step [data-act=saveRouteStop]');
      if (saveStop) return saveStop.click();
      const reply = e.target.closest('.unit-entry form')?.querySelector('button[type=submit]');
      if (reply) return reply.click();
      const unitNext = document.querySelector('.dock-step [data-act=continueVanAddress]');
      if (unitNext) return focusPoint(unitNext);
      if (e.target.closest('.unit-entry'))
        return enterFloor();
      const next =
        document.querySelector('.dock-step [data-act=showCarry]') || e.target.closest('details')?.querySelector('summary');
      focusPoint(next);
      if (next?.id === 'floorValue') revealInput(next);
      return;
    }
    if (e.target.id === 'manual')
      return modal.querySelector('[data-act=useManual],[data-act=direct]').click();
    if (e.target.id === 'block') return modal.querySelector('[data-act=setBlock]').click();
    if (!e.shiftKey && e.target.matches('#finish [data-field=n0], #finish [data-field=n1]')) {
      e.preventDefault();
      if (!e.repeat) document.querySelector('.dock-step [data-act=next]')?.click();
      return;
    }
    if (e.target.dataset.person === 'phone') e.target.blur();
  };
  document.oninput = (e) => {
    const carryKey = e.target.dataset.field || e.target.dataset.call;
    if (/^(helpers|n)[01]$/.test(carryKey)) {
      const value = e.target.closest('details')?.querySelector('[data-carry-value="' + carryKey + '"]');
      if (value)
        value.textContent = e.target.value.trim()
          ? carryKey.startsWith('n')
            ? '작성함'
            : e.target.value
          : '선택';
    }
    if (e.target.matches('[data-field=pickupDate],[data-call=pickupDate]')) {
      updatePickupDate(e.target);
      return;
    }
    if (e.target.id === 'manual' && pageHistory.pages[pageHistory.parentPageId]) {
      pageHistory.pages[pageHistory.parentPageId].manualText = e.target.value;
      saveSession();
      return;
    }
    if (authEvent(e, contactEditor(), save)) return;
    if (questionFlow.sheet === 'call' && e.target.dataset.call === 'contactTime') {
      consultationDraft.data.contactTime = e.target.value.trim();
      save();
      return;
    }
    const k = e.target.dataset.field;
    if (!k || k === 'date') return;
    const v = e.target.value.trim(),
      i = stopForStage(questionFlow.step);
    if (k === 'requestNote') {
      const target = questionFlow.sheet === 'call' ? consultationDraft.data : d;
      consultationRequests.setNote(target, v);
      refreshPreview();
      save();
      return;
    }
    if (k === 'area' || /^(detail|handoff|f|n)[01]$/.test(k)) return applyStopInput(e.target, k, v, i);
    writeEstimateField(d, k, v);
    if (k === 'storagePeriod' || k === 'storagePacking') refreshStorage(document.querySelector('main'), d);
    if (tripText.isTime(k) || k === 'rideRequested' || k === 'cargo') refreshPreview();
    if (k === 'phone')
      document.querySelectorAll('.err').forEach((el) => {
        el.textContent = '';
      });
    save();
  };
}
