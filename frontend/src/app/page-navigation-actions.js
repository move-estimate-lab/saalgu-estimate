import { scheduleReplies } from '../features/conversation/model/schedule-turns';
import { editDestination } from '../features/navigation/services/edit-destination';
import {
  stage,
  editCommand,
  stageEditCommands,
} from '../features/navigation/model/stages';
import { back, leaveEdit, startEdit } from './page-history';
import { d } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { truck } from '@move-estimate-lab/quote-domain';
import { servicesState } from '../features/navigation/model/question-state';
import { draw } from './render';
import { reveal } from '../features/shell/controller/reading-position';
import { revealPendingQuestion } from './navigation/dock';
import { focusPoint } from '../shared/browser/focus';
import { followQuestion } from '../features/navigation/controller/follow-question';
import { save } from './persist-estimate';
function editQuoteAnswer({ action, button }, openSheet) {
  const destination = editDestination({
    action,
    currentStage: questionFlow.step,
    van: d.size === truck,
    fromAnswer: button.hasAttribute('data-answer') || Boolean(button.closest('.van-recap')),
  });
  if (!destination) return;
  if (destination.kind === 'size-sheet') return openSheet('size');
  startEdit(destination.edit);
  questionFlow.step = destination.target;
  if (destination.placePhase) {
    const visit = (pageHistory.pages[pageHistory.id] ||= {});
    visit.placePhase = destination.placePhase;
  }
  servicesState.choosingService = destination.edit.serviceOnly;
  draw();
  if (action === 'revisedate' || action === 'revisecargo') {
    const input = action === 'revisedate' ? document.querySelector('#dateValue') : document.querySelector('[data-field=cargo]');
    if (input?.closest('details')) input.closest('details').open = true;
    input?.focus({
      preventScroll: true,
    });
    reveal(input);
  } else if (servicesState.choosingService || button.dataset.answer === editCommand(stage.plan)) {
    followQuestion(document.querySelector('.service-question') || document.querySelector('#dateQuestion') || document.querySelector('main'));
  } else if (button.dataset.answer && document.querySelector('#tail .preference')) {
    const methods = document.querySelector('#tail .preference');
    methods.open = true;
    followQuestion(methods);
  } else if (action === 'originExtras' && document.querySelector('#finish')) {
    const note = document.querySelector('#finish [data-field=n0]');
    if (note?.closest('details')) note.closest('details').open = true;
    followQuestion(document.querySelector('#finish'));
  } else focusPoint(document.querySelector('main h1,main h2') || document.querySelector('main'));
  save();
  return;
}
export function createNavigationPageActions({ openSheet, advance }) {
  const edit = (event) => editQuoteAnswer(event, openSheet);
  return {
    findStep() {
      return revealPendingQuestion();
    },
    returnToCall: back,
    cancelEdit() {
      return leaveEdit();
    },
    back() {
      return back();
    },
    chatRide: () => openSheet('ride'),
    ...Object.fromEntries(scheduleReplies.map(({ field, action }) => [action, () => openSheet(field)])),
    chatNote0: () => openSheet('note0'),
    chatNote1: () => openSheet('note1'),
    chatUnit0: () => openSheet('unit0'),
    chatUnit1: () => openSheet('unit1'),
    chatVanScope: () => openSheet('vanScope'),
    chatKitchen: () => openSheet('kitchen'),
    editService: edit,
    answerDate: () => openSheet('revisedate'),
    revisedate: edit,
    revisecargo: edit,
    originExtras: edit,
    ...Object.fromEntries(stageEditCommands.map((command) => [command, edit])),
    next() {
      return advance();
    },
  };
}
