import { currentChatTurn } from '../navigation/current-conversation';
import { afterChatDates, afterChatPickup } from '../plan/chat-schedule';
import { openChatTurn } from '../chat-visit';
import { stage, nextQuestion } from '../../features/navigation/model/stages';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { focusStorageDates } from '../../features/calendar/controller/storage-focus';
import { followQuestion } from '../../features/navigation/controller/follow-question';
import { modal } from '../../features/shell/workspace/host-elements';
import { d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { consultationDraft } from '../../features/consultation/model/active-draft';
import { dateLabel } from '../../entities/plan/model/display';
import { pickupError } from '../../entities/schedule/services/storage';
import { planReady } from '../../entities/plan/model/conditions';
import { refreshStorage } from '../../features/plan/question-controller';
import { refreshPreview } from '../../features/consultation/refresh';
import { save } from '../persist-estimate';
import { clearFeedback, fieldIssue } from '../../features/shell/controller/field-feedback';
import { recordMoveDate, recordPickupDate } from '../../entities/schedule/services/update-move-date';
import { onVanStep } from '../../features/navigation/van-navigation';
import { draw } from '../render';
import { route } from '../page-history';
import { showingTrip } from '../../features/navigation/current-trip';
function updatePickupDate(input, deferred = false) {
  const call = input.hasAttribute('data-call');
  const data = call ? consultationDraft.data : d;
  const error = recordPickupDate(data, input.value, deferred);
  if (error) return fieldIssue(call ? '[data-call=pickupDate]' : '[data-field=pickupDate]', error);
  refreshPickupDate(input, data);
  save();
  if (!call) afterChatPickup();
}
function refreshPickupDate(input, data) {
  const call = input.hasAttribute('data-call');
  const row = input.closest('.date-line');
  row.querySelector('[data-date-label]').textContent = dateLabel(input.value);
  row.querySelector('[data-act=pickupLater]').setAttribute('aria-pressed', String(!!data.pickupDeferred));
  if (call) refreshPreview();
  else refreshStorage(document.querySelector('main'), data);
  if (pickupError(data) && document.activeElement !== input) focusStorageDates(call ? modal : document.querySelector('main'));
}
function setDate(v, deferred = false, period = '') {
  const error = recordMoveDate(d, v, deferred, period);
  if (error) return fieldIssue('#dateValue', error);
  save();
  return afterMoveDate();
}
function afterMoveDate() {
  clearFeedback(document.querySelector('[data-field=pickupDate]'));
  clearFeedback(document.querySelector('#dateValue'));
  if (onVanStep('schedule') && !hasStorage(d)) return afterChatDates();
  if (showingTrip() && !hasStorage(d)) {
    draw(false);
    followQuestion(document.querySelector('.trip-date'));
    return;
  }
  if (currentChatTurn() === 'storeDate') return openChatTurn('pickupDate');
  if (hasStorage(d)) {
    draw(false);
    // Reveal the fee or validation message with the pickup field before editing.
    focusStorageDates(document.querySelector('main'), true);
    return;
  }
  if (!questionFlow.edit && planReady(d)) route(nextQuestion(stage.plan));
  else {
    draw(false);
    followQuestion(document.querySelector('#dateQuestion'));
  }
}
export { updatePickupDate, refreshPickupDate, setDate, afterMoveDate };
