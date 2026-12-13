import { itemQuantity } from '../../../entities/inventory/model/quantity';

// Keep a typed but unfinished count out of the quote. A blank field may be
// transient during replacement, so only explain it on blur or confirmation.
function validate(input: HTMLInputElement, confirm: boolean) {
  input.setCustomValidity('');
  const valid = input.validity.valid;
  const issue = valid ? '' : input.validity.stepMismatch ? '정수만 입력' : itemQuantity.issue;
  input.setCustomValidity(issue);
  const message = input.closest('.quantity-stepper')?.querySelector<HTMLElement>('[role="alert"]');
  if (message) message.textContent = confirm || input.value || input.validity.badInput ? issue : '';
  if (valid) input.removeAttribute('aria-invalid');
  else input.setAttribute('aria-invalid', 'true');
  return valid;
}

export const quantityFeedback = {
  typing: (input: HTMLInputElement) => validate(input, false),
  confirm: (input: HTMLInputElement) => validate(input, true),
};
