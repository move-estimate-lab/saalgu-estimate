import { positionChatTurn } from '../navigation/controller/chat-position';
import { followQuestion } from '../navigation/controller/follow-question';
import { stopForStage } from '../navigation/model/stages';
import { fieldIssue } from '../shell/controller/field-feedback';
import { questionFlow } from '../navigation/model/question-flow';
import { pageHistory } from '../navigation/model/history-state';
import {
  addressHistory,
  hasFloor,
  setBlock,
  toggleDestination,
} from '../../entities/address/model/place';
import { acceptStopAddress, streetAddressIssue } from '../../entities/address/model/address-answer';
import { buildingPanel, tail } from './ui/AddressQuestion';
import { currentStopQuestion, currentStopView } from './current-phase';
import { focusPoint } from '../../shared/browser/focus';
import { cancelReveal, introduce, reveal, visibleBounds } from '../shell/controller/reading-position';
import { renderContent } from '../../shared/ui/root';
import { names } from '@move-estimate-lab/quote-domain';
export function createAddressPageController({ currentChatTurn, alignDock, revealInput, getPageEstimate, save, push, back, draw }) {
  function chooseAddress(value, verified, site = {}) {
    const d = getPageEstimate();
    const error = streetAddressIssue(value);
    if (error) return fieldIssue('#manual', error);
    const i = stopForStage(questionFlow.step);
    delete pageHistory.pages[pageHistory.parentPageId].manualText;
    acceptStopAddress(d, i, {address: value, verified, site});
    pageHistory.pages[pageHistory.parentPageId].expanded = false;
    if (questionFlow.edit) pageHistory.pages[pageHistory.parentPageId].edit = questionFlow.edit;
    save();
    questionFlow.afterClose = revealAddressStep;
    back();
  }
  function enterFloor() {
    const question = currentStopQuestion(stopForStage(questionFlow.step));
    if (question !== 'unit' && question !== 'floor') return;
    if (question === 'unit') {
      push();
      pageHistory.pages[pageHistory.id] = { placePhase: 'floor' };
      draw();
      save();
    }
    const field = document.querySelector<HTMLInputElement>('#floorValue');
    if (!field) return;
    focusPoint(field.disabled ? document.querySelector<HTMLButtonElement>('#floor [aria-pressed=true]') : field);
    if (!field.disabled) field.select();
    reveal(document.querySelector('#floor'), {
      preview: 245,
    });
  }
  function revealAddressStep() {
    const d = getPageEstimate();
    const first = document.querySelector('.unit-entry input');
    if (first) {
      const turn = first.closest<HTMLElement>('[data-chat-question]');
      if (turn) positionChatTurn(turn);
      focusPoint(first);
      revealInput(first);
      return;
    }
    const floor = document.querySelector('#floor');
    if (floor && !hasFloor(d, stopForStage(questionFlow.step))) {
      // Position the new address screen before typing starts. Do not chase each keystroke.
      focusPoint(floor.querySelector('input'));
      cancelReveal();
      const { top, bottom } = visibleBounds(),
        rect = floor.getBoundingClientRect();
      // Do not scroll into empty space in anticipation of a future answer.
      const shift =
        rect.top < top ? rect.top - top : Math.max(0, Math.min(rect.top - top, rect.bottom - bottom));
      if (shift > 2 || shift < -2)
        window.scrollBy({
          top: shift,
          behavior: 'instant',
        });
      introduce(floor);
      return;
    }
    followQuestion(floor || document.querySelector('#tail'), {
      preview: 240,
    });
  }
  function updateTail(i, scroll = true) {
    const tailElement = document.querySelector('#tail');
    if (!tailElement) return;
    const stop = currentStopView(i);
    if (document.querySelector('#building')) renderContent(document.querySelector('#building'), buildingPanel(stop));
    renderContent(tailElement, tail(stop, currentChatTurn() === 'carry' + i ? 'chat' : 'form'));
    alignDock();
    if (scroll)
      reveal(
        document.querySelector<HTMLElement>('#building .question:last-of-type') ||
          tailElement.querySelector('.question:last-of-type') ||
          tailElement,
      );
  }
  function chooseBlock(value, uncertain = false) {
    const d = getPageEstimate();
    const i = stopForStage(questionFlow.step);
    setBlock(d, i, value, uncertain);
    questionFlow.expanded = false;
    if (questionFlow.sheet === 'block') {
      pageHistory.pages[pageHistory.parentPageId].expanded = false;
      if (questionFlow.edit) pageHistory.pages[pageHistory.parentPageId].edit = questionFlow.edit;
      save();
      questionFlow.afterClose = revealAddressStep;
      back();
    } else {
      save();
      draw(false);
      revealAddressStep();
    }
  }
  function refreshCurrentAddress(i) {
    const d = getPageEstimate();
    const current = document.querySelector('[data-current-address]');
    if (current) {
      const address = addressHistory(d, i);
      current.querySelector('.history-detail').textContent = address.detail;
      current.querySelector('.history-street').textContent = address.street;
      document.querySelector('.last-answer[data-answer=search]')?.setAttribute(
        'aria-label',
        names[i] + ' · ' + address.full + ' 수정',
      );
    }
  }
  function changePendingArea(enterArea) {
    const d = getPageEstimate();
    if (enterArea && d.pending) delete d.quickPending;
    else toggleDestination(d);
    Object.assign((pageHistory.pages[pageHistory.id] ||= {}), {
      placePhase: d.pending ? 'address' : 'search',
    });
    questionFlow.expanded = false;
    save();
    draw(false);
    return followQuestion(document.querySelector('.pending-destination') || document.querySelector('.address-entry') || document.querySelector('#tail'));
  }

  return {
    chooseAddress,
    enterFloor,
    revealAddressStep,
    updateTail,
    chooseBlock,
    refreshCurrentAddress,
    changePendingArea,
  };
}
