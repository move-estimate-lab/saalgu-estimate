import { confirmTransportConditions } from '@move-estimate-lab/quote-domain/estimate-record';
import { currentStopContinue, currentStopQuestion } from './current-phase';
import { stopPrompts } from '../../entities/address/model/stop-prompts';
import { followQuestion } from '../navigation/controller/follow-question';
import { stageForStop } from '../navigation/model/stages';
import { questionFlow } from '../navigation/model/question-flow';
import { pageHistory } from '../navigation/model/history-state';
import { focusPoint } from '../../shared/browser/focus';
import { confirmStopFloor } from '../../entities/address/services/floor-editor';
import { renderContent } from '../../shared/ui/root';
import {
  hasHistory,
} from '../../entities/address/model/place';
import { fieldIssue } from '../shell/controller/field-feedback';
import { reveal } from '../shell/controller/reading-position';
import { confirmUnitFloor, stopAnswers } from '../../entities/address/services/answers';
import { onVanStep } from '../navigation/van-navigation';
import { vanFlowState } from '../navigation/model/van-position';
import { deferStopAddress, restoreStopAddress, streetAddressIssue } from '../../entities/address/model/address-answer';
import { showMap } from './controller/route-map';
export function createAddressPageActions({
  currentChatTurn,
  getPageEstimate,
  startEdit,
  doneEdit,
  push,
  back,
  draw,
  save,
  afterVanAddress,
  advance,
  openSheet,
  routeMaps,
  onDistanceChanged,
  page,
  lookup,
}) {
  const { changePendingArea, chooseAddress, chooseBlock, enterFloor, updateTail } = page;
  const { finishAddress, leaveAddressResults, openAddressSearch } = lookup;
  function editStreet({ action }) {
    startEdit({ streetOnly: true });
    const index = Number(action.slice(-1));
    questionFlow.step = stageForStop(index);
    pageHistory.pages[pageHistory.id] = {placePhase:'search', manualText: getPageEstimate()['a'+index] || ''};
    draw();
    save();
    focusPoint(document.querySelector('.address-search-trigger'));
  }
  function editUnitAddress({ action }) {
    startEdit({
      detailOnly: true,
    });
    questionFlow.step = stageForStop(Number(action.slice(-1)));
    pageHistory.pages[pageHistory.id] = {
      placePhase: 'address',
    };
    draw();
    save();
    return focusPoint(document.querySelector('.unit-entry input'));
  }
  function editStopFloor({action}) {
    startEdit({floorOnly: true});
    questionFlow.step = stageForStop(Number(action.slice(-1)));
    pageHistory.pages[pageHistory.id] = {placePhase:'floor'};
    draw();
    save();
    const field = document.querySelector<HTMLInputElement>('#floorValue');
    focusPoint(field?.disabled ? document.querySelector('#floor [aria-pressed=true]') : field);
    reveal(document.querySelector('#floor'));
  }
  function editStopTransport({ action }) {
    startEdit({
      transportOnly: true,
    });
    questionFlow.step = stageForStop(Number(action.slice(-1)));
    pageHistory.pages[pageHistory.id] = { placePhase: 'carry' };
    draw();
    save();
    const panel = document.querySelector('#tail .quick-transport');
    focusPoint(panel?.querySelector('[aria-pressed=true]') || panel?.querySelector('.carry'));
    reveal(panel || document.querySelector('#tail'));
    return;
  }
  function nextCarryTurn(phase) {
    const manualFloor = pageHistory.pages[pageHistory.id]?.manualFloor;
    push();
    pageHistory.pages[pageHistory.id] = { placePhase: phase, manualFloor };
    questionFlow.expanded = false;
    draw();
    save();
    focusPoint(document.querySelector('#chat-question') || document.querySelector('#finish h2'));
  }
  function continueAfterTransport(index) {
    const data = getPageEstimate();
    if (questionFlow.edit?.transportOnly || questionFlow.edit?.floorOnly) {
      return doneEdit();
    }
    const next = stopPrompts.next(data, index);
    if (next) return nextCarryTurn(next.phase);
    if (currentChatTurn() === 'carry' + index)
      return nextCarryTurn('carryNote');
    return advance();
  }
  function editCarryDetails({ action }) {
    const index = Number(action.slice(-1));
    startEdit({ carryDetailsOnly: true });
    questionFlow.step = stageForStop(index);
    pageHistory.pages[pageHistory.id] = { placePhase: 'carryDetails' };
    draw();
    save();
    focusPoint(document.querySelector('#finish h2'));
  }
  function editRouteStop({ action }) {
    const index = action === 'editRouteStop0' ? 0 : 1;
    const data = getPageEstimate();
    startEdit({ routeStop: index, originalFloor: data['f' + index] });
    questionFlow.step = stageForStop(index);
    pageHistory.pages[pageHistory.id] = {manualText: data['a' + index] || ''};
    draw();
    save();
    focusPoint(document.querySelector('#route-stop-title'));
  }
  function saveStopNote({ action, stopIndex }) {
    const input = document.querySelector<HTMLTextAreaElement>('#chatStopNote');
    if (!input || questionFlow.sheet || (stopIndex !== 0 && stopIndex !== 1)) return;
    stopAnswers.note(getPageEstimate(), stopIndex, action === 'skipStopNote' ? '' : input.value);
    delete pageHistory.pages[pageHistory.id].chatNote;
    save();
    return advance();
  }
  const addressPageActions = {
    answerStopChoice({ value, stopIndex, button }) {
      const prompt = stopPrompts.history.fromTurn(button.closest('[data-chat-question]')?.dataset.chatQuestion);
      if (!prompt || prompt.index !== stopIndex || questionFlow.sheet || prompt.id !== currentChatTurn()) return;
      const data = getPageEstimate();
      if (!stopAnswers.choice(data, prompt, value)) return;
      return nextCarryTurn(stopPrompts.next(data, prompt.index, prompt.field)?.phase ?? 'carryNote');
    },
    sendStopNote: saveStopNote,
    skipStopNote: saveStopNote,
    editRouteStop0: editRouteStop,
    editRouteStop1: editRouteStop,
    saveRouteStop({ stopIndex }) {
      if (questionFlow.edit?.routeStop !== stopIndex) return;
      confirmUnitFloor(getPageEstimate(), stopIndex, questionFlow.edit.originalFloor);
      return doneEdit();
    },
    editStreet0: editStreet,
    editStreet1: editStreet,
    editFloor0: editStopFloor,
    editFloor1: editStopFloor,
    unit0: editUnitAddress,
    unit1: editUnitAddress,
    saveUnit() {
      const d = getPageEstimate();
      if (questionFlow.sheet !== 'unit0' && questionFlow.sheet !== 'unit1') return;
      const stop = questionFlow.sheet === 'unit0' ? 0 : 1;
      stopAnswers.unit(d, stop, document.querySelector<HTMLInputElement>('#unitDetail').value);
      save();
      return back();
    },
    showCarry({ stopIndex }) {
      const d = getPageEstimate();
      const decision = currentStopContinue(stopIndex);
      if (!decision) return;
      if (decision.action === 'enterFloor') return enterFloor();
      const error = confirmStopFloor(d, stopIndex);
      if (error) return document.querySelector<HTMLInputElement>('#floorValue')?.reportValidity();
      if (decision.action === 'save') {
        return doneEdit();
      }
      Object.assign((pageHistory.pages[pageHistory.id] ||= {}), { placePhase: 'floor' });
      push();
      pageHistory.pages[pageHistory.id] = { placePhase: 'carry', manualFloor: true };
      if (
        !questionFlow.edit?.transportOnly &&
        d['equipmentOnly' + stopIndex] &&
        !hasHistory(d, stopIndex)
      )
        questionFlow.expanded = 'quick';
      draw(false);
      save();
      const record = document.querySelector('#building .building-history');
      followQuestion(record || document.querySelector('#tail'), {
        previous: document.querySelector('.answer-turn'),
        // Keep the final deferral option visible when the whole list fits.
        preview: record ? 175 : Infinity,
      });
      return;
    },
    togglePlace() {
      if (questionFlow.edit?.transportOnly) return;
      const prior = pageHistory.pages[pageHistory.parentPageId];
      if (
        prior?.edit?.returnId === questionFlow.edit?.returnId &&
        (prior?.placePhase === 'address' || prior?.placePhase === 'floor') &&
        prior.s === questionFlow.step &&
        prior.vanStep === vanFlowState.step
      ) {
        questionFlow.afterClose = enterFloor;
        return back();
      }
      push();
      Object.assign((pageHistory.pages[pageHistory.id] ||= {}), {
        placePhase: 'floor',
      });
      draw(false);
      save();
      enterFloor();
      return;
    },
    openAddressSearch() {
      return openAddressSearch();
    },
    closeLookup() {
      return back();
    },
    regionBuilding() {
      const d = getPageEstimate();
      return finishAddress(d.area, false, {}, true);
    },
    manualAddress({ action }) {
      return leaveAddressResults(() => openSheet(action));
    },
    sendChatStreet() {
      const address = document.querySelector<HTMLTextAreaElement>('#chatStreet')?.value.trim() || '';
      const error = streetAddressIssue(address);
      if (error) return fieldIssue('#chatStreet', error);
      return finishAddress(address, false, {});
    },
    useManual() {
      const address = document.querySelector<HTMLInputElement>('#manual').value.trim();
      const error = streetAddressIssue(address);
      if (error) return fieldIssue('#manual', error);
      questionFlow.afterClose = () => finishAddress(address, false, {});
      return back();
    },
    $transport({ stopIndex, transportChoice }) {
      if (stopAnswers.transport(getPageEstimate(), stopIndex, transportChoice.method))
        return continueAfterTransport(stopIndex);
    },
    carryDetails0: editCarryDetails,
    carryDetails1: editCarryDetails,
    map({ button }) {
      return showMap(button, getPageEstimate, onDistanceChanged, routeMaps);
    },
    deferOrigin({ stopIndex }) {
      if (stopIndex !== 0) return;
      return leaveAddressResults(() => {
        deferStopAddress(getPageEstimate(), 0);
        if (questionFlow.edit?.streetOnly) return doneEdit();
        if (questionFlow.edit?.routeStop === 0) {
          draw(false);
          save();
          return;
        }
        save();
        if (onVanStep('origin')) return afterVanAddress(0);
        return advance();
      });
    },
    keepAddress({ stopIndex }) {
      return leaveAddressResults(() => {
        const d = getPageEstimate();
        restoreStopAddress(d, stopIndex);
        if (d['a' + stopIndex]) finishAddress(d['a' + stopIndex], false, {}, !!d['region' + stopIndex]);
      });
    },
    search() {
      push();
      pageHistory.pages[pageHistory.id] = {
        placePhase: 'search',
      };
      if (questionFlow.edit)
        questionFlow.edit = {
          ...questionFlow.edit,
          transportOnly: false,
          detailOnly: false,
        };
      draw();
      save();
      return focusPoint(document.querySelector('.address-search-trigger'));
    },
    direct() {
      return chooseAddress(document.querySelector<HTMLInputElement>('#manual').value, false);
    },
    block() {
      return openSheet('block');
    },
    unknownBlock() {
      return chooseBlock('', true);
    },
    setBlock() {
      if (!document.querySelector<HTMLInputElement>('#block').value.trim())
        return fieldIssue('#block', '동을 입력해 주세요.');
      return chooseBlock(document.querySelector<HTMLInputElement>('#block').value);
    },
    transport0: editStopTransport,
    transport1: editStopTransport,
    pending({ action }) {
      const d = getPageEstimate();
      if (action === 'pending' && pageHistory.pages[pageHistory.id]?.lookup !== undefined)
        return leaveAddressResults(() => document.querySelector<HTMLButtonElement>('.pending-link')?.click());
      if (
        action === 'pending' &&
        (questionFlow.edit?.routeStop === 1 || currentStopQuestion(1) === 'search' || ((!d.pending || d.quickPending) && !d.region1))
      ) {
        // A search string is not an address the customer agreed to share.
        deferStopAddress(d, 1);
        if (questionFlow.edit?.streetOnly) return doneEdit();
        if (questionFlow.edit?.routeStop === 1) {
          draw(false);
          save();
          return;
        }
        save();
        return advance();
      }
      return changePendingArea(false);
    },
    confirm({ stopIndex }) {
      const d = getPageEstimate();
      confirmTransportConditions(d, stopIndex);
      save();
      return advance();
    },
  };
  return addressPageActions;
}
