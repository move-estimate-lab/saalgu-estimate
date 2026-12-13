import { pageHistory } from '../features/navigation/model/history-state';
import { push } from './page-history';
import { showNextQuestion } from './show-next-question';
import { save } from './persist-estimate';

export function openChatTurn(turn) {
  push();
  pageHistory.pages[pageHistory.id] = { chatTurn: turn };
  showNextQuestion();
  save();
}
