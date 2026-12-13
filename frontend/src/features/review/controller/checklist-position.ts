import { fullyInView, visibleBounds } from '../../shell/controller/reading-position';
import { navigationState } from '../../navigation/model/interaction';
import { restoreReadingPosition } from '../../navigation/controller/focus';
import { focusPoint } from '../../../shared/browser/focus';

const buttonSelector = '#reviewQuestions [data-act=reviewAnswer]';

// The one-tap shortcut and the expanded list share the same command.
// Only the control in the current disclosure state is a valid return target.
function visibleTasks() {
  const checks = document.querySelector<HTMLDetailsElement>('#reviewQuestions details');
  const selector = checks?.open
    ? '#reviewQuestions details [data-act=reviewAnswer]'
    : '#reviewQuestions [data-check-shortcut]';
  return [...document.querySelectorAll<HTMLButtonElement>(selector)];
}

// Direct visits from the saved-quote card should reveal the first complete
// instruction, with the save action in reach above it on short phones.
export function openReviewChecklist() {
  const checks = document.querySelector<HTMLDetailsElement>('#reviewQuestions details');
  const summary = checks?.querySelector('summary');
  if (!checks || !summary) return;
  checks.open = true;
  focusPoint(summary);
  const first = checks.querySelector(buttonSelector);
  const bounds = visibleBounds();
  if (first && first.getBoundingClientRect().bottom > bounds.bottom)
    restoreReadingPosition(summary, bounds.top, document.querySelector('#reviewAnswersTitle'));
}

// When an answer is supplied its row disappears. Keep the surrounding list
// in place and give focus to the next useful row, including after an edit
// that enlarged the route or cargo above this checklist.
export function checklistPosition(trigger = navigationState.lastTrigger) {
  if (!(trigger instanceof HTMLButtonElement) || !trigger.isConnected || !trigger.matches(buttonSelector))
    return;
  const items = visibleTasks();
  return {
    value: trigger.dataset.value,
    index: items.indexOf(trigger),
    top: trigger.getBoundingClientRect().top,
    heading: document.querySelector('#reviewQuestions summary')?.getBoundingClientRect().top,
  };
}

export function restoreChecklist(position?: ReturnType<typeof checklistPosition>) {
  if (!position) return false;
  const summary = document.querySelector<HTMLElement>('#reviewQuestions summary');
  const items = visibleTasks();
  const same = items.find((item) => item.dataset.value === position.value);
  const next = same || items[position.index];
  if (next && fullyInView(next) && Math.abs(next.getBoundingClientRect().top - position.top) <= 1)
    focusPoint(next);
  else if (next) restoreReadingPosition(next, position.top);
  else if (summary && position.heading !== undefined) restoreReadingPosition(summary, position.heading);
  else
    focusPoint(
      document.querySelector('.review-answers .summary-row:last-of-type') ||
        document.querySelector('#reviewAnswersTitle'),
    );
  return true;
}
