import { continueVanTrip } from './van-flow';
import { currentChatTurn } from '../navigation/current-conversation';
import { d } from '../../features/estimate/model/draft';
import { tripText } from '../../entities/schedule/model/requested-time';
import { onVanStep } from '../../features/navigation/van-navigation';
import { stage } from '../../features/navigation/model/stages';
import { confirmSchedule } from '../../entities/schedule/services/schedule-validation';
import { pickupError } from '../../entities/schedule/services/storage';
import { openChatTurn } from '../chat-visit';
import { route } from '../page-history';

export function afterChatDates() {
  if (confirmSchedule(d)) return false;
  if (onVanStep('schedule')) {
    continueVanTrip();
    return true;
  }
  const time = tripText.next(d);
  if (time) openChatTurn(time);
  else route(stage.origin);
  return true;
}

export function afterChatPickup() {
  if (currentChatTurn() !== 'pickupDate' || pickupError(d)) return false;
  return afterChatDates();
}
