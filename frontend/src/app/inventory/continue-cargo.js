import { unansweredWork } from '../../entities/inventory/model/handling';
import { nextPackingQuestion } from '../../entities/inventory/model/packing-check';
import { pageHistory } from '../../features/navigation/model/history-state';
import { d } from '../../features/estimate/model/draft';
import { onVanStep } from '../../features/navigation/van-navigation';
import { openChatTurn } from '../chat-visit';
import { continueVanTrip } from '../plan/van-flow';

// Close the editor's history entry before advancing. Back then returns to
// the question with its confirmed items, not to a second copy of the panel.
export function continueCargo(advance, { offeredLarge = false, offeredWork = false } = {}) {
  // A return to a completed question is an edit, including when only
  // some items were answered. A new visit still asks about new items only.
  const visit = pageHistory.pages[pageHistory.id];
  if (offeredWork && visit?.chatTurn === 'itemWork') visit.chatTurn = 'reviewItemWork';
  const next = nextPackingQuestion(d, { offeredLarge, includeEmptyList: true });
  if (next === 'largeItemStatus') return openChatTurn(next);
  if (!offeredWork && unansweredWork(d).length) return openChatTurn('itemWork');
  if (onVanStep('cargo')) return continueVanTrip();
  return next ? openChatTurn(next) : advance();
}
