import { focusPoint } from '../../../shared/browser/focus';
import { modal } from '../../shell/workspace/host-elements';
import { reveal } from '../../shell/controller/reading-position';
export function focusStorageDates(root, preferStart = false) {
  const message = root.querySelector('.storage-result');
  const start = root.querySelector('#dateValue,[data-call=date]');
  const pickup = root.querySelector('[data-field=pickupDate],[data-call=pickupDate]');
  if (!message || !pickup) return;
  for (let parent = pickup.parentElement; parent; parent = parent.parentElement)
    if (parent.matches('details')) parent.open = true;
  const input = preferStart && start?.hasAttribute('aria-errormessage') ? start : pickup;
  focusPoint(input);
  const row = input.closest('.date-line,.schedule-entry,label') || input;
  if (root === modal)
    return row.scrollIntoView({
      block: 'center',
    });
  reveal(row, {
    following: message.getBoundingClientRect().bottom - row.getBoundingClientRect().bottom,
  });
}
