import { tripText } from '../../entities/schedule/model/requested-time';
import { currentChatTurn } from '../navigation/current-conversation';
import { writeEstimateField } from '../forms/estimate-answer';
import { pageHistory } from '../../features/navigation/model/history-state';
import { openChatTurn } from '../chat-visit';
import { afterChatDates } from './chat-schedule';
import { applyPlanAnswer } from '../../entities/plan/services/selection';
import { stage } from '../../features/navigation/model/stages';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { committed, d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { back, doneEdit, push, pushServiceChoice, route, startEdit } from '../page-history';
import { answerHelp } from '../../entities/plan/model/conditions';
import { captureScheduleDates, confirmSchedule } from '../../entities/schedule/services/schedule-validation';
import { servicesState } from '../../features/navigation/model/question-state';
import { draw } from '../render';
import { save } from '../persist-estimate';
import { focusPoint } from '../../shared/browser/focus';
import { followPage, followQuestion } from '../../features/navigation/controller/follow-question';
import { modal } from '../../features/shell/workspace/host-elements';
import { applyPlanChoice } from './apply';
import { focusStorageDates } from '../../features/calendar/controller/storage-focus';
import { today } from '../../entities/schedule/model/dates';
import { setDate, updatePickupDate } from '../calendar/page-controller';
import { continueCargo } from '../inventory/continue-cargo';
import { afterVanAddress, applyVanChoice, finishVanPlan } from './van-flow';
import { onVanStep } from '../../features/navigation/van-navigation';
import { setSize } from './set-size';
function confirmHelp({ action, value }) {
  if (!questionFlow.edit) push();
  if (action === 'answerHelp') answerHelp(d, value);
  questionFlow.choosingHelp = false;
  draw();
  save();
  return followQuestion(document.querySelector('#dateQuestion'));
}
function choosePlanService({ value: type }) {
  return applyPlanChoice(type, (data) => applyPlanAnswer(data, { kind: 'scope', value: type }, questionFlow.edit), {
    panel: false,
  });
}

export function createPlanPageActions({ acceptInventory, advance }) {
  function openStorageEdit(target) {
    const addingStorage = !hasStorage(d);
    startEdit({ dateOnly: true });
    questionFlow.step = stage.plan;
    if (addingStorage) applyPlanAnswer(d, { kind: 'storage', enabled: true });
    servicesState.choosingService = false;
    draw();
    save();
    const root = document.querySelector('main');
    if (target === 'timing') return followQuestion(root.querySelector('[data-answer=removeStorage]'));
    if (addingStorage && !d.date) return followQuestion(root.querySelector('#dateValue'));
    return focusStorageDates(root);
  }
  function continueSchedule() {
    if (confirmSchedule(d, questionFlow.edit ? captureScheduleDates(committed) : undefined)) return focusStorageDates(document.querySelector('main'));
    save();
    return advance();
  }
  function sendTripText({ action, button }) {
    const visit = pageHistory.pages[pageHistory.id];
    const reply = button.closest('[data-trip-reply]');
    const field = reply?.dataset.tripReply;
    const editing = questionFlow.sheet === field;
    if (!tripText.isField(field) || (!editing && currentChatTurn() !== field)) return;
    const value = action === 'skipTripText' ? '' : reply.querySelector('input').value;
    writeEstimateField(d, field, value);
    if (editing) { save(); return back(); }
    // A completed visit must display the latest answer on browser Back.
    // Keep local text only while that question is unfinished.
    delete visit.chatText;
    return afterChatDates();
  }
  const actions = {
    sendTripText,
    skipTripText: sendTripText,
    answerRide({ value }) {
      writeEstimateField(d, 'rideRequested', value);
      if (questionFlow.sheet === 'ride') { save(); return back(); }
      finishVanPlan();
    },
    editStorageTiming: () => openStorageEdit('timing'),
    storagePlan: () => openStorageEdit('pickup'),
    changeStaff({ button }) {
      const history = button.closest('.plan-recap');
      if (history) history.open = false;
      return followQuestion(document.querySelector('#staffChoices'));
    },
    answerHelp: confirmHelp,
    keepHelp: confirmHelp,
    continueVanAddress({ stopIndex }) {
      return afterVanAddress(stopIndex);
    },
    vanOption({ value }) {
      const select = data => applyPlanAnswer(data, { kind: 'van', value });
      if (questionFlow.edit) {
        if (!select(d)) return;
        if (questionFlow.edit.serviceOnly) return doneEdit();
        servicesState.choosingService = questionFlow.choosingHelp = false;
        draw();
        save();
        return followQuestion(document.querySelector('#dateQuestion'));
      }
      return applyVanChoice(select);
    },
    cargoDone({ action, button }) {
      if (action === 'cargoDone' && !acceptInventory(button)) return;
      if (onVanStep('cargo')) return continueCargo(advance);
      push();
      servicesState.choosingCargo = false;
      servicesState.choosingService = true;
      draw();
      followPage();
      save();
    },
    $size({ value }) {
      return setSize(value);
    },
    $type: choosePlanService,
    addStorage() {
      pushServiceChoice('보관이사');
      applyPlanAnswer(d, { kind: 'storage', enabled: true });
      save();
      draw();
      return followQuestion(document.querySelector('#dateQuestion'));
    },
    storeToday() {
      return setDate(today());
    },
    removeStorage() {
      pushServiceChoice(d.storagePacking || '상담 후 결정');
      applyPlanAnswer(d, { kind: 'storage', enabled: false });
      save();
      draw();
      return followQuestion(document.querySelector('#dateQuestion'));
    },
    $staff({ value, button }) {
      const keepFocus = button.closest('[data-layout="edit"],[data-layout="summary"]');
      applyPlanAnswer(d, { kind: 'kitchen', value });
      save();
      draw();
      if (keepFocus) return focusPoint(document.querySelector('#staffChoices [aria-pressed=true]'));
      return followQuestion(document.querySelector('#dateQuestion'));
    },
    continueTrip() {
      // "아직 미정" answers the date, even when the van schedule already
      // has a separate action for leaving the form.
      if (onVanStep('schedule') && !hasStorage(d) && !d.date && !d.period && !d.dateDeferred)
        return setDate('', true);
      if (confirmSchedule(d, questionFlow.edit ? captureScheduleDates(committed) : undefined)) return focusStorageDates(document.querySelector('main'));
      if (onVanStep('schedule')) return afterChatDates();
      return route(stage.destination);
    },
    continueStorage: continueSchedule,
    deferDate() {
      return setDate('', true);
    },
    pickupLater({ button }) {
      const input = button.closest('.date-line').querySelector('.date-picker');
      input.value = '';
      updatePickupDate(input, true);
      return;
    },
  };
  /** @type {import('../../features/plan/hooks/usePlanChoice').PlanSelectionHandler} */
  const select = (answer, button) => {
    switch (answer.kind) {
      case 'scope': return actions.$type({ value: answer.value });
      case 'van': return actions.vanOption({ value: answer.value });
      case 'storage': return answer.enabled ? actions.addStorage() : actions.removeStorage();
      case 'kitchen': return actions.$staff({ value: answer.value, button });
      case 'size': return actions.$size({ value: answer.value });
    }
  };
  return { actions, select };
}
