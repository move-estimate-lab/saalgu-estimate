import { contactFieldSelectors } from '../../features/contact/controller/field-selectors';
import {verificationButton} from '../../features/shell/controller/dialog-field';
import { reveal, visibleBounds, cancelReveal, introduce, reduceMotion } from '../../features/shell/controller/reading-position';
import { focusPoint } from '../../shared/browser/focus';
import { contactIssues } from '../../features/contact/services/issues';
import { fieldIssue } from '../../features/shell/controller/field-feedback';
import { d } from '../../features/estimate/model/draft';
import { showMissingConsent } from '../../features/contact/controller/consents';
import { phoneOK } from '../../entities/contact/model/phone';

// Show the alternatives or consent alongside the field when the keyboard leaves room.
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
  const section = field.matches('[data-person]') && field.closest('.contact-sheet');
  if (!section)
    return reveal(field, {
      following: 12,
    });
  const end = section.querySelector('.required-head');
  if (!end)
    return reveal(field, {
      following: 12,
    });
  const bounds = visibleBounds();
  const bottom = end.getBoundingClientRect().bottom;
  const height = bottom - section.getBoundingClientRect().top;
  if (height <= bounds.bottom - bounds.top)
    return reveal(section, {
      preview: height,
    });
  reveal(field, {
    following: Math.max(0, bottom - field.getBoundingClientRect().bottom),
  });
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
