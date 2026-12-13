import { checklistPosition, restoreChecklist } from '../../features/review/controller/checklist-position';
import { resumeChatQuestion } from '../../features/conversation/return-to-question';
import { pageHistory } from '../../features/navigation/model/history-state';
import { toolsDialog } from '../../features/shell/workspace/tool-host';
import { restoreReadingPosition } from '../../features/navigation/controller/focus';
import { fullyInView, reveal, visibleBounds } from '../../features/shell/controller/reading-position';
import { openSections, restoreSections } from '../../features/navigation/reading-sections';

// Capture the trigger before the editor closes; restore it against the newly rendered estimate.
export function inventoryPageReturn(closeTools, draw) {
  const opened = openSections();
  const keepPrice = fullyInView(document.querySelector('#reviewPrice'));
  const trigger = toolsDialog.returnTo;
  const top = trigger?.isConnected ? trigger.getBoundingClientRect().top : toolsDialog.returnTop;
  const checklist = checklistPosition(trigger);
  const selector = trigger?.matches('[data-tool=inventory]')
    ? trigger.matches('.extra-cargo')
      ? '.extra-cargo'
      : toolsDialog.returnSelector || '[data-tool=inventory]'
    : trigger?.matches('[data-tool=more]')
      ? '[data-tool=more]'
      : null;
  return () => {
    const currentVisit = pageHistory.pages[pageHistory.id];
    const restoreReply = currentVisit?.chatReturn ? { ...currentVisit } : undefined;
    closeTools();
    draw(false);
    restoreSections(opened);
    if (restoreChecklist(checklist) || resumeChatQuestion(restoreReply)) return;
    const visible = (query) =>
      [...document.querySelectorAll('#app ' + query)].find((el) => el.getClientRects().length);
    const target =
      (selector && visible(selector)) ||
      visible('[data-tool=inventory]') ||
      document.querySelector('#reviewAnswersTitle') ||
      document.querySelector('.dock-open');
    const leading = keepPrice ? target?.closest('.review-sheet')?.querySelector('.review-pricing') : null;
    restoreReadingPosition(target, top ?? visibleBounds().top, leading);
    const pricing = target?.closest('.review-pricing');
    if (pricing) reveal(pricing);
  };
}
