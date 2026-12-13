import { revealInput } from './navigation/contact-focus';
import { focusPoint } from '../shared/browser/focus';
import { focusInventoryAnswer } from '../features/inventory/controller/packing-reminder';
import { toolsDialog } from '../features/shell/workspace/tool-host';
import { selectControl } from './forms/choice-dialog';
import { openTools } from './tool-panels';

// Answer commands continue through the same form/chat dispatcher as the
// original row. Only nested item fields and the meeting point need a reveal.
export function editInventoryAnswer(command) {
  openTools('inventory');
  focusInventoryAnswer(toolsDialog, command, selectControl.openField);
}

export function reviewAnswer(command, estimate) {
  if (estimate?.looseBreakdown && (command === 'looseBoxes' || command === 'looseItems')) return 'countLoose';
  if (/^meeting[01]$/.test(command)) {
    const field = document.querySelector('.meeting [data-field=handoff' + command.at(-1) + ']');
    if (field) {
      field.closest('details').open = true;
      focusPoint(field);
      revealInput(field);
    }
    return;
  }
  if (
    command === 'inventory' ||
    ['largeItems', 'looseItems', 'looseBoxes'].includes(command) ||
    /^item\d+$/.test(command)
  ) {
    editInventoryAnswer(command);
    return;
  }
  return command;
}
