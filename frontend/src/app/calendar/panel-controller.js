import { answerSession } from '../answer-session';
import { afterChatPickup } from '../plan/chat-schedule';
import { calendarEdit } from './edit-session';
import { staffSession } from '../staff-session';
import { stage } from '../../features/navigation/model/stages';
import { panelControllerState } from '../../features/calendar/model/selection';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { d } from '../../features/estimate/model/draft';
import { servicesState } from '../../features/navigation/model/question-state';
import { closeTools, leaveTools } from '../tool-panels';
import { showingTrip } from '../../features/navigation/current-trip';
import { dateLabel } from '../../entities/plan/model/display';
import { modal } from '../../features/shell/workspace/host-elements';
import { afterMoveDate, refreshPickupDate } from './page-controller';
import { recordMoveDate, recordPickupDate } from '../../entities/schedule/services/update-move-date';
import { save } from '../persist-estimate';
import { draw } from '../render';
import { followQuestion } from '../../features/navigation/controller/follow-question';
import { fieldIssue } from '../../features/shell/controller/field-feedback';
import { refreshPreview } from '../../features/consultation/refresh';

function applyCalendar(day, period = panelControllerState.calendarPeriod.trim()) {
  const field = panelControllerState.field;
  const session = calendarEdit.current;
  const draft = session?.staff;
  const answer = session?.answer;
  if (answer && answerSession.schedule !== answer) return closeTools();
  if (draft && staffSession.current?.panel !== draft) return closeTools();

  const target = session?.data ?? d;
  const pickup = field === 'pickupDate' || field === 'callPickupDate';
  return leaveTools(() => {
    if (!answer) return finishCalendar(field, day, target, pickup, draft);
    closeTools();
    if (answerSession.schedule === answer) answer.changes.publish();
  }, () => {
    const error = pickup ? recordPickupDate(target, day) : recordMoveDate(target, day, !day && !field, period);
    if (error) {
      fieldIssue('#quoteTools .calendar-month', error);
      return false;
    }
    if (!draft && !answer) save();
  });
}

function finishCalendar(field, day, target, pickup, draft) {
  closeTools();
  if (draft) {
    staffSession.current?.changes.publish();
    document.querySelector('#case-panel-fields [data-value="' + (field || 'moveDate') + '"]')?.focus({preventScroll:true});
    return;
  }
  if (field) {
    const root = field === 'pickupDate' ? document.querySelector('main') : modal;
    const trigger = root.querySelector('[data-tool=calendar][data-value="' + field + '"]');
    if (trigger) {
      trigger.value = day;
      if (pickup) refreshPickupDate(trigger, target);
      else {
        trigger.querySelector('[data-date-label]').textContent = dateLabel(day);
        refreshPreview();
      }
      if (field === 'pickupDate' && afterChatPickup()) return;
      trigger.focus({preventScroll:true});
    }
    return;
  }
  const fromPlan = questionFlow.step === stage.plan && !!d.type && !servicesState.choosingService;
  if ((fromPlan || showingTrip()) && document.querySelector('#dateValue')) return afterMoveDate();
  draw(false);
  followQuestion(document.querySelector('.trip-date') || document.querySelector('main [data-act=revisedate]') ||
    document.querySelector('main [data-tool=calendar]') || document.querySelector('main'));
}

export { applyCalendar };
