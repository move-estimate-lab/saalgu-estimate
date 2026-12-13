import { contactFieldSelectors } from '../../features/contact/controller/field-selectors';
import { revealDialogField, verificationButton } from '../../features/shell/controller/dialog-field';
import { reveal, visibleBounds, cancelReveal, introduce, reduceMotion, fullyInView } from '../../features/shell/controller/reading-position';
import { focusPoint } from '../../shared/browser/focus';
import { contactIssues } from '../../features/contact/services/issues';
import { fieldIssue } from '../../features/shell/controller/field-feedback';
import { d } from '../../features/estimate/model/draft';
import { showMissingConsent } from '../../features/contact/controller/consents';
import { phoneOK } from '../../entities/contact/model/phone';

const contactInputs = '[data-person], [data-field=contactTime], [data-call=contactTime]';

// Done can blur a field before the keyboard has finished closing. Keep that
// field for the resize only, yielding to any new intent to focus or scroll.
export function observeContactKeyboard() {
  const viewport = window.visualViewport;
  if (!viewport) return;
  let last: { field: HTMLInputElement; height: number } | undefined;
  function clear() { last = undefined; }
  document.addEventListener('focusout', (event) => {
    const field = event.target;
    if (event.relatedTarget || !(field instanceof HTMLInputElement) || !field.matches(contactInputs)) return;
    const panel = field.closest('dialog[open] .panel-body');
    const section = field.closest('.contact-sheet');
    if (panel?.scrollTop || (section && section.getBoundingClientRect().top < visibleBounds().top))
      last = { field, height: viewport.height };
  });
  for (const type of ['focusin', 'pointerdown', 'touchmove', 'wheel', 'keydown'])
    document.addEventListener(type, clear, { capture: true, passive: true });
  viewport.addEventListener('resize', () => {
    if (!last || viewport.height <= last.height || viewport.scale !== 1) return;
    const { field } = last;
    if (!field.isConnected) return clear();
    if (field.closest('dialog[open]')) revealDialogField(field);
    else revealInput(field);
    last.height = viewport.height;
  });
}

function revealInput(field) {
  // Stepper validation fits inside the control. Reserving room for a separate
  // message below it pans a visible quantity when focus moves from + to input.
  const stepper = field.closest('.quantity-stepper');
  if (stepper) return reveal(stepper);
  const context = field.matches('input') && field.closest('[data-input-context]');
  if (context) return reveal(field, { previous: context });
  const verify = verificationButton(field);
  if (verify)
    return reveal(field, {
      following: verify.getBoundingClientRect().bottom - field.getBoundingClientRect().bottom,
    });
  // Keep the composer and its alternative answers together above the keyboard.
  // A search or a deferral must not disappear underneath the price bar.
  const replies = field.matches('input,textarea') && field.closest('[data-reply-composer]')?.closest('[data-chat-replies]');
  if (replies) return reveal(replies, { previous: replies.closest('[data-chat-question]') });
  // Keep the contact heading with the control whenever it fits. Chasing the
  // consent below it pushes the login action behind the fixed page header.
  const sheet = field.matches(contactInputs) && field.closest('.contact-sheet');
  if (sheet) {
    if (sheet.getBoundingClientRect().top >= visibleBounds().top && fullyInView(field)) return;
    return reveal(field, { previous: sheet });
  }
  reveal(field, { following: 12 });
}

function focusContactSection(opening = false) {
  const section = document.querySelector('.contact-sheet');
  if (!section) return;
  const firstEmpty = ['[data-person=name]', '[data-person=phone]'].find(
    (selector) => !section.querySelector<HTMLInputElement>(selector).value.trim(),
  );
  const field = section.querySelector(firstEmpty || '[data-field=contactTime]');
  if (opening) {
    // Enter the new form directly. Never pan through the entire quote, or
    // through an expanded route, while the keyboard is opening.
    cancelReveal();
    window.scrollBy({
      top: section.getBoundingClientRect().top - visibleBounds().top,
      behavior: 'instant',
    });
    introduce(section);
  }
  focusPoint(field);
  if (!opening) revealContactSection(section, field);
}

function revealContactSection(section, field) {
  const { top, bottom } = visibleBounds();
  const end = field.getBoundingClientRect().bottom;
  const start = section.getBoundingClientRect().top;
  if (end - start > bottom - top) return revealInput(field);
  window.scrollBy({
    top: start - top,
    behavior: reduceMotion.matches ? 'instant' : 'smooth',
  });
}

function revealReviewIssue() {
  const issue = contactIssues(d)[0];
  if (!issue) return;
  if (issue.field === 'consent') {
    if (showMissingConsent(document.querySelector('.contact-sheet'), true)) return;
    const master = document.querySelector('.contact-sheet [data-required]');
    focusPoint(master);
    reveal(master.closest('.required'));
    return;
  }
  const field = document.querySelector('.contact-sheet ' + contactFieldSelectors[issue.field]);
  if (!field) return;
  if (
    field instanceof HTMLInputElement &&
    field.matches('[data-person=phone]') &&
    field.value.trim() &&
    !phoneOK(d)
  )
    return fieldIssue(contactFieldSelectors[issue.field], issue.message);
  for (let parent = field.parentElement; parent; parent = parent.parentElement)
    if (parent instanceof HTMLDetailsElement) parent.open = true;
  focusPoint(field);
  if (field.matches('[data-person]'))
    return revealContactSection(field.closest('.contact-sheet'), field);
  revealInput(field);
}

export { revealInput, focusContactSection, revealReviewIssue };
