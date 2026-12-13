import { rememberProgress } from './draft/progress';
import { staffSession } from './staff-session';
import { stage } from '../features/navigation/model/stages';
import { questionFlow } from '../features/navigation/model/question-flow';
import { pageHistory } from '../features/navigation/model/history-state';
import { specialPage, editorRequestId } from '../features/shell/workspace/route';
import { refreshQuote } from './quote/refresh';
import { saveSession } from './save-session';
import { snapshot } from './capture-page';
function save({ beforeReturn = false } = {}) {
  if (questionFlow.step === stage.receipt || (specialPage && !editorRequestId)) return;
  if (editorRequestId) staffSession.current?.changes.publish();
  // An applied dialog commits now, then redraws the page on return. Updating
  // its hidden price here would show the new price alongside the old answers.
  if (!beforeReturn) refreshQuote();
  rememberProgress();
  pageHistory.pages[pageHistory.id] = snapshot();
  saveSession();
}
export { save };
