import { positionChatTurn } from './chat-position';
import { modal } from '../../shell/workspace/host-elements';
import { toolsDialog } from '../../shell/workspace/tool-host';
import { focusPoint } from '../../../shared/browser/focus';
import { cancelReveal, introduce, reveal } from '../../shell/controller/reading-position';

function followChatTurn(turn: HTMLElement) {
  focusPoint(turn.querySelector('#chat-question') || turn);
  positionChatTurn(turn);
}

function followQuestion(el, options = {}) {
  if (!el || modal.open || toolsDialog.open) return;
  const turn = el.closest('[data-chat-question]');
  if (turn && el.matches('#tail,#dateQuestion,.place-editor,.service-question,.pending-destination')) {
    return followChatTurn(turn);
  }
  const focus = el.matches('details') ? el.querySelector('summary') : el.querySelector('h1,h2') || el;
  focusPoint(focus);
  if (el.id === 'helperQuestion') {
    const choices = el.querySelector('.stack');
    introduce(el);
    return reveal(focus, {
      ...options,
      following: choices.getBoundingClientRect().bottom - focus.getBoundingClientRect().bottom,
    });
  }
  reveal(el, {
    preview: 310,
    animate: true,
    ...options,
  });
}

function followPage(previous = null) {
  const turn = document.querySelector<HTMLElement>('[data-chat-question],[data-chat-review]');
  if (turn) return followChatTurn(turn);
  const review = document.querySelector('main .review-sheet');
  if (review) {
    // Opening the estimate after a scrolled item list starts at its price.
    // Restoring an edit follows its own return anchor, not this entry path.
    cancelReveal();
    focusPoint(review.querySelector('h1, h2') || review);
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  const target =
    document.querySelector('main #dateQuestion:not([hidden])') ||
    document.querySelector(
      'main #helperQuestion,main .place-editor,main .cargo-picker,main .trip-date,main .service-question,main .address-entry,main .welcome',
    ) ||
    document.querySelector('main h1') ||
    document.querySelector('main');
  followQuestion(target, {
    previous,
  });
}

function followTransport() {
  const panel = document.querySelector('#tail .preference');
  followQuestion(panel || document.querySelector('#tail'), {
    preview: 220,
  });
}

export { followQuestion, followPage };
