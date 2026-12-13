import { answerSheetCommand } from '../features/conversation/model/answer-sheet';
import { openChatTurn } from './chat-visit';
import { d } from '../features/estimate/model/draft';
import { createInventoryActions } from './inventory/page-actions';
import { stopForStage } from '../features/navigation/model/stages';
import { contactEditor, handoffSource } from './forms/contact-editor';
import { resumeCall, showCallbackEstimate } from './page-sheets';
import { save } from './persist-estimate';
import { submitEstimate } from './submit-estimate';
import { reviewAnswer } from './review-answer';
import { reviewPageActions } from './review-actions';
import { createConsultationActions } from '../features/consultation/page-actions';
import { createPlanPageActions } from './plan/page-actions';
import { createDraftPageActions } from './draft/page-actions';
import { createNavigationPageActions } from './page-navigation-actions';
import { authClick } from '../features/contact/controller/verification';
import { transportChoices } from '../entities/address/model/place';
import { questionFlow } from '../features/navigation/model/question-flow';
// Translate delegated DOM events into feature commands.
export function initializeFlow({ addressActions, validCounts, advance, openSheet, renderSheet }) {
  const inventory = createInventoryActions({ validCounts, advance, openSheet });
  const plan = createPlanPageActions({ acceptInventory: inventory.accept, advance });
  const pageActions = {
    ...inventory.actions,
    keepStoreDate: () => openChatTurn('pickupDate'),
    callReview: showCallbackEstimate,
    accountContact: () => openSheet('accountContact'),
    ...reviewPageActions,
    ...addressActions,
    ...createConsultationActions({
      handoffSource,
      openSheet,
      renderSheet,
      resumeCall,
      save,
      submit: submitEstimate,
    }),
    ...plan.actions,
    ...createDraftPageActions(openSheet),
    ...createNavigationPageActions({ openSheet, advance }),
  };
  document.onclick = (event) => {
    const button = event.target.closest('button');
    if (!button || authClick(button, contactEditor(), save)) return;
    const key = button.dataset.key;
    const action = button.dataset.act === 'reviewAnswer'
      ? reviewAnswer(button.dataset.value, d)
      : button.dataset.chatEdit || button.dataset.answer || button.dataset.act;
    if (button.dataset.act === 'reviewAnswer' && !action) return;
    if (!questionFlow.sheet && !questionFlow.edit &&
        button.closest('[data-chat-reply], [data-chat-question], .review-sheet')) {
      const sheet = answerSheetCommand(action, d.size);
      if (sheet) return openSheet(sheet);
    }
    const transportChoice = transportChoices.find((choice) => choice.action === action);
    let command = action;
    if (button.dataset.request) command = '$request';
    else if (key) command = ['$size', '$type', '$staff'].includes('$' + key) ? '$' + key : '$condition';
    else if (transportChoice) command = '$transport';
    if (!Object.hasOwn(pageActions, command)) return;
    return pageActions[command]({
      action,
      key,
      button,
      transportChoice,
      stopIndex: stopForStage(questionFlow.step),
      value: button.dataset.answerValue || button.dataset.value || button.textContent,
    });
  };
  return plan.select;
}
