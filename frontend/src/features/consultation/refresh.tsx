import { d } from '../estimate/model/draft';
import { questionFlow } from '../navigation/model/question-flow';
import { preparationOverview } from './preparation';
import { questionSummary } from './ui/FollowUpQuestions';
import { renderContent } from '../../shared/ui/root';
import { meetingLabel, reviewTripNotes } from '../../entities/estimate/model/summary';
function refreshPreview() {
  if (questionFlow.sheet !== 'call') {
    const pickup = document.querySelector('#reviewPickup');
    if (pickup) pickup.textContent = reviewTripNotes(d, { editable: true });
    const box = document.querySelector('#reviewQuestions');
    if (box) {
      const summary = questionSummary(preparationOverview(d));
      {
        const expanded = box.querySelector('details')?.open;
        renderContent(box, summary);
        if (expanded && box.querySelector('details')) box.querySelector('details').open = true;
      }
      for (const title of document.querySelectorAll<HTMLElement>('[data-meeting]'))
        title.textContent = meetingLabel(d, Number(title.dataset.meeting));
    }
    return;
  }
}
export { refreshPreview };
