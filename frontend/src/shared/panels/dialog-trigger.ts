import type { MouseEventHandler } from 'react';

// WebKit leaves pointer-activated buttons unfocused. Give the dialog the same return
// target for a tap, a click and a keyboard activation before it takes focus.
export function dialogTrigger(open: () => void): MouseEventHandler<HTMLButtonElement> {
  return (event) => {
    event.currentTarget.focus({ preventScroll: true });
    open();
  };
}

// A mobile keyboard can close between mousedown and click, moving Save or
// Close away from the tap. Keep the field focused until ordinary activation.
// Don't invoke the action here: a drag or cancelled press must do nothing.
export const holdFieldFocus: MouseEventHandler<HTMLElement> = (event) => {
  if (event.button !== 0 || !(event.target instanceof Element) || !event.target.closest('button')) return;
  const field = document.activeElement;
  if (!field?.matches('[data-panel-field-group] input')) return;
  const dialog = field.closest('dialog[open]');
  if (dialog && dialog === event.currentTarget.closest('dialog')) event.preventDefault();
};
