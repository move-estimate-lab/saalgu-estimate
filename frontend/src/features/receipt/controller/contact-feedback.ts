import { phoneHint, phoneLabel } from '../../../entities/contact/model/phone';
import { accordion } from '../../../shared/disclosure/accordion';
import { fieldIssue } from '../../shell/controller/field-feedback';
import { focusPoint } from '../../../shared/browser/focus';
import { reveal } from '../../shell/controller/reading-position';

export const contactFeedback = {
  focusSubmit(form: HTMLFormElement) {
    focusPoint(form.querySelector('button[type=submit]'));
  },
  invalid() {
    fieldIssue('[data-correction]', phoneHint);
  },
  showError(form: HTMLFormElement) {
    const button = form.querySelector('button[type=submit]');
    if (document.activeElement !== button) return;
    const hint = form.querySelector<HTMLElement>('.correction-hint');
    if (!button || !hint) return;
    const view = window.visualViewport;
    const top = Math.max(
      view?.offsetTop || 0,
      document.querySelector('#app header')?.getBoundingClientRect().bottom || 0,
    );
    const bottom = (view?.offsetTop || 0) + (view?.height || innerHeight);
    const start = hint.getBoundingClientRect().top,
      end = button.getBoundingClientRect().bottom;
    if (start < top || end > bottom) reveal(hint, { following: end - start });
  },
  finish(host: HTMLFormElement, input: HTMLInputElement, phone: string) {
    input.value = phoneLabel(phone);
    const details = host.closest('details'),
      summary = details?.querySelector('summary');
    if (!details || !summary) return;
    accordion.set(summary, details, false);
    if (details.contains(document.activeElement) || document.activeElement === document.body)
      focusPoint(summary);
  },
};
