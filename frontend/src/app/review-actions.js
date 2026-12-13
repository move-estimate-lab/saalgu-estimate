import { quotePreviews } from '../entities/quote/preview';
import { consultationRequests } from '../entities/estimate/model/requests';
import { focusContactSection, revealReviewIssue } from './navigation/contact-focus';
import { accordion } from '../shared/disclosure/accordion';
import { save } from './persist-estimate';
import { d } from '../features/estimate/model/draft';
import { questionFlow } from '../features/navigation/model/question-flow';
import { consultationDraft } from '../features/consultation/model/active-draft';
import { openSections, restoreSections } from '../features/navigation/reading-sections';
import { push } from './page-history';
import { draw } from './render';
import { reusableContact } from '../features/consultation/consultation-draft';
import { refreshPreview } from '../features/consultation/refresh';
function showReviewIssue() {
  return revealReviewIssue();
}
function openContact(intent) {
  const opening = !questionFlow.contacting;
  if (opening) {
    const opened = openSections();
    push();
    questionFlow.contacting = intent;
    draw(false);
    restoreSections(opened);
  }
  focusContactSection(opening);
  if (opening) save();
  return;
}
const reviewPageActions = {
  contactSection() {
    return openContact({ kind: 'consultation' });
  },
  returnToQuote() {
    questionFlow.contacting = false;
    draw();
    save();
  },
  bookQuote({ value }) {
    const amount = quotePreviews.read(d)?.fixedAmount;
    if (amount && Number(value) === amount) return openContact({ kind: 'booking', amount });
    // A visible button can outlive its rate, e.g. over midnight.
    save();
  },
  reuseContact() {
    const values = reusableContact(d, consultationDraft.session);
    if (values.name || values.phone) {
      delete d.consents;
      delete d.verification;
      delete d.demoVerified;
    }
    Object.assign(d, values);
    save();
    draw(false);
    return focusContactSection();
  },
  jumpContact: showReviewIssue,
  reviewIssue: showReviewIssue,
  terms({ button }) {
    const group = button.closest('.required').querySelector('.individual');
    accordion.set(button, group, group.hidden, {
      group: button.closest('.required'),
    });
    button.textContent = group.hidden ? '개별 보기' : '접기';
    return;
  },
  $request({ button }) {
    const target = questionFlow.sheet === 'call' ? consultationDraft.data : d;
    const selected = consultationRequests.toggle(target, button.dataset.request);
    button.setAttribute('aria-pressed', String(selected));
    refreshPreview();
    save();
    return;
  },
};
export { reviewPageActions };
