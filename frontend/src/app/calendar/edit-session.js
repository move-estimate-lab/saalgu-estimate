import { answerSession } from '../answer-session';
import { staffSession } from '../staff-session';
import { consultationDraft } from '../../features/consultation/model/active-draft';
import { d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { openCalendarSelection } from '../../features/calendar/model/selection';

// Capture the owning draft when the calendar opens. A nested sheet may be closed
// by browser history before the selected day is committed.
let editing = null;
export const calendarEdit = {
  open(mode) {
    const staff = staffSession.current?.panel?.section.kind === 'schedule' ? staffSession.current?.panel : null;
    const answer = answerSession.schedule;
    const data = staff?.data ?? answer?.data ?? (questionFlow.sheet === 'call' ? consultationDraft.data : d);
    editing = { data, staff, answer };
    openCalendarSelection(data, mode);
  },
  get current() {
    return editing;
  },
  close() {
    editing = null;
  },
};
