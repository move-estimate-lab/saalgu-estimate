import { vanFlowState } from '../features/navigation/model/van-position';
import { nextQuestionAction } from '../features/navigation/services/advance-question';
import { afterVanAddress, continueVanConditions, finishVanPlan } from './plan/van-flow';
import { onVanStep } from '../features/navigation/van-navigation';
import { committed, d } from '../features/estimate/model/draft';
import { captureScheduleDates } from '../entities/schedule/services/schedule-validation';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { doneEdit, route } from './page-history';
import { focusStorageDates } from '../features/calendar/controller/storage-focus';
import { confirmTransportConditions } from '@move-estimate-lab/quote-domain/estimate-record';
import { hasFloor } from '../entities/address/model/place';
import { draw } from './render';
import { submitEstimate } from './submit-estimate';
import { error, fieldIssue } from '../features/shell/controller/field-feedback';
function advance(enterFloor) {
  const vanStep = onVanStep() ? vanFlowState.step : '';
  const originalSchedule = questionFlow.edit ? captureScheduleDates(committed) : undefined;
  const action = nextQuestionAction(d, questionFlow, vanStep, originalSchedule);
  if (action.rememberStop !== undefined) confirmTransportConditions(d, action.rememberStop);
  switch (action.kind) {
    case 'route':
      return route(action.step);
    case 'finish-edit':
      return doneEdit();
    case 'van-address':
      return afterVanAddress(1);
    case 'van-conditions':
      return continueVanConditions();
    case 'van-schedule':
      return finishVanPlan();
    case 'storage-dates':
      return focusStorageDates(document.querySelector('main'));
    case 'invalid-person':
      return fieldIssue('[data-person=' + action.field + ']', action.message);
    case 'error':
      return error(action.message);
    case 'submit':
      return submitEstimate(false);
    case 'contact':
      return document.querySelector('.dock-step [data-act=contactSection]')?.click();
    case 'missing-answer': {
      const field = action.stopCommand && document.querySelector('[data-chat-review] .review-answers [data-act=' + action.stopCommand + ']');
      (field || document.querySelector('[data-act=' + action.command + ']'))?.click();
      if (
        questionFlow.edit &&
        action.stop !== undefined &&
        d['a' + action.stop] &&
        !hasFloor(d, action.stop)
      ) {
        pageHistory.pages[pageHistory.id].placePhase = 'address';
        draw(false);
        enterFloor();
      }
    }
  }
}
export { advance };
