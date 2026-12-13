import { type FormEvent, useLayoutEffect, useRef, useState } from 'react';
import { useReceiptCorrection } from './useReceiptCorrection';
import type { ReceiptOwner, SavedContact } from '../contracts/phone';
interface ContactFeedback {
  focusSubmit(form: HTMLFormElement): void;
  invalid(): void;
  showError(form: HTMLFormElement): void;
  finish(form: HTMLFormElement, input: HTMLInputElement, phone: string): void;
}

export function useReceiptContactForm(
  contact: { phone: string },
  owner: ReceiptOwner | undefined,
  onSaved: (value: SavedContact) => void,
  feedback: ContactFeedback,
) {
  const [savedNumber, setSavedNumber] = useState(contact.phone);
  const form = useRef<HTMLFormElement>(null);
  const correction = useReceiptCorrection(owner, (updated) => {
    onSaved(updated);
    setSavedNumber(updated.phone);
  });
  useLayoutEffect(() => {
    if (!form.current || correction.status !== 'error') return;
    feedback.showError(form.current);
  }, [correction.status, feedback]);
  const pending = correction.status === 'saving';
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const host = event.currentTarget;
    const input = host.querySelector('input');
    if (!input) return;
    feedback.focusSubmit(host);
    const result = await correction.save(input.value);
    if (!host.isConnected) return;
    if (result === 'invalid') {
      feedback.invalid();
      return;
    }
    if (!result) return;
    feedback.finish(host, input, result.phone);
  }
  return { form, savedNumber, correction, pending, submit };
}
