import { stage, stopForStage } from '../../features/navigation/model/stages';
import { modal } from '../../features/shell/workspace/host-elements';
import { btn } from '../../features/shell/ui/base';
import { hasFloor } from '../../entities/address/model/place';
import { d } from '../../features/estimate/model/draft';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { refreshQuestionProgress } from './progress';
import { renderContent } from '../../shared/ui/root';
import { projectAction } from '../../shared/ui/DockAction';
import { go } from '../../features/navigation/ui/QuestionControls';
import { showingTrip } from '../../features/navigation/current-trip';
import { currentStopContinue, currentStopQuestion, reusableStreet } from '../../features/address/current-phase';
import { fullyInView, isSideDock, visibleBounds, reduceMotion, reveal } from '../../features/shell/controller/reading-position';
import { focusPoint } from '../../shared/browser/focus';
import { followQuestion } from '../../features/navigation/controller/follow-question';
import { submissionState } from '../../features/consultation/model/submission-state';
import { reusableContact } from '../../features/consultation/consultation-draft';
import { consultationDraft } from '../../features/consultation/model/active-draft';
import { contactAction } from '../../features/contact/services/contact-action';
import { quotePreviews } from '../../entities/quote/preview';
import { toolsDialog } from '../../features/shell/workspace/tool-host';

// Keep the price and the current action in the same places throughout the questions.
function pendingStep() {
  const main = document.querySelector('#app main');
  const find = (selector) => main.querySelector(selector);
  if (find('#helperQuestion')) return ['운반 도움 선택', find('#helperQuestion')];
  if (find('#staffChoices[data-layout=question]')) return ['포장 선택', find('#staffChoices')];
  if (find('#floor') && !hasFloor(d, stopForStage(questionFlow.step))) return ['층수 입력', find('#floor input')];
  if (find('.quick-transport')) return ['운반 선택', find('.quick-transport')];
  if (find('#tail .question, #building .question')) {
    const questions = main.querySelectorAll('#building .question,#tail .question');
    return ['엘리베이터 선택', questions[questions.length - 1]];
  }
  return ['날짜 선택', find('#dateQuestion')];
}

function alignDock() {
  refreshQuestionProgress();
  const dock = document.querySelector('.quote-dock');
  if (!dock) return;
  const slot = dock.querySelector('.dock-step');
  function project(commands) {
    const marker = document.querySelector(
      commands.map((cmd) => 'main template[data-dock-command="' + cmd + '"]').join(','),
    );
    if (!marker) return false;
    // Clearing a fallback leaves a stable container for the question's portal.
    renderContent(slot, null);
    projectAction(slot, marker);
    return true;
  }
  function fallback(node) {
    projectAction(slot, null);
    renderContent(slot, node);
  }
  // The multi-item editor owns one commit command in either presentation.
  // Empty-list replies stay in the conversation, where "none" and "later" differ.
  if (project(['cargo'])) return;
  if (document.querySelector('main [data-chat-question]')) {
    // Chat replies live next to the prompt. The price bar has no second navigation path.
    fallback(null);
    return;
  }
  if (project(['saveRouteStop'])) return;
  const stop = stopForStage(questionFlow.step);
  if (stop !== undefined && !showingTrip()) {
    const question = currentStopQuestion(stop);
    if (question === 'search') {
      const saved = reusableStreet(stop);
      fallback(saved ? go('기존 주소 사용', 'keepAddress') : null);
      return;
    }
    if (question === 'vanUnit' && project(['continueVanAddress'])) return;
    const decision = currentStopContinue(stop);
    if (decision) {
      fallback(go(decision.label, 'showCarry'));
      return;
    }
  }
  if (document.querySelector('#dateQuestion [data-awaiting-choice]') && !document.querySelector('#staffChoices[data-layout=question]')) {
    fallback(null);
    return;
  }
  if (project(['saveStaffQuote', 'contactSection', 'next', 'confirm', 'returnToCall', 'continueTrip', 'continueStorage', 'deferDate'])) {
    reviewAction();
  } else {
    const [label, target] = pendingStep();
    fallback(target ? btn('findStep', label, 'go action-locate', "accent") : null);
    updateStepHint();
  }
}

function revealPendingQuestion() {
  const [, target] = pendingStep();
  if (!target) return;
  if (document.querySelector('.dock-step [data-more]')) {
    const bounds = visibleBounds();
    const cards = [...target.querySelectorAll('.carry')].filter((card) => card.offsetHeight);
    const next = cards.find((card) => card.getBoundingClientRect().bottom > bounds.bottom);
    if (!next) return;
    const remaining = cards.at(-1).getBoundingClientRect().bottom - bounds.bottom;
    const distance = Math.min(
      remaining,
      Math.max((bounds.bottom - bounds.top) / 2, next.getBoundingClientRect().top - bounds.top),
    );
    focusPoint(next);
    window.scrollBy({
      top: distance,
      behavior: reduceMotion.matches ? 'instant' : 'smooth',
    });
    return;
  }
  if (target.matches('.quick-transport,#staffChoices,.question')) {
    const first = target.querySelector('.carry-grid button') || target.querySelector('button');
    focusPoint(first || target);
    const heading = target.querySelector('h2');
    if (heading && !reduceMotion.matches)
      heading.animate(
        [
          {
            color: 'var(--accent)',
          },
          {
            color: 'var(--ink)',
          },
        ],
        {
          duration: 900,
        },
      );
    // Start at the question so the drawings, labels and prices have context.
    (heading || target).scrollIntoView({
      block: 'start',
      behavior: reduceMotion.matches ? 'instant' : 'smooth',
    });
    return;
  }
  if (target.id === 'dateQuestion') {
    focusPoint(target.querySelector('.rough-period:not([hidden]) #storagePeriod,#dateValue'));
    reveal(target, {
      preview: 240,
    });
    return;
  }
  followQuestion(target);
}

function reviewAction() {
  const button = document.querySelector<HTMLButtonElement>('.dock-step button');
  if (questionFlow.step !== stage.review || !button || !document.querySelector('.contact-sheet') || submissionState.posting) return;
  const reuse = document.querySelector<HTMLButtonElement>('.contact-sheet [data-act=reuseContact]');
  if (reuse) reuse.disabled = !Object.keys(reusableContact(d, consultationDraft.session)).length;
  const contact = questionFlow.contacting;
  const price = contact && contact.kind === 'booking' ? quotePreviews.read(d)?.fixedAmount : undefined;
  const action = contactAction(d, contact, price);
  button.classList.toggle('action-prompt', action.command !== 'next');
  button.dataset.act = action.command;
  button.textContent = action.label;
}

function updateStepHint() {
  const button = document.querySelector<HTMLButtonElement>('.dock-step [data-act=findStep]');
  if (!button || toolsDialog.open || modal.open) return;
  const [label, target] = pendingStep();
  if (target?.matches('#floor input')) {
    const rect = target.getBoundingClientRect();
    const bounds = visibleBounds();
    const visible = rect.top >= bounds.top && rect.bottom <= bounds.bottom;
    if (button.textContent !== label) button.textContent = label;
    if (visible && document.activeElement === button) focusPoint(target);
    button.hidden = visible;
    return;
  }
  const choices = target?.querySelector('.carry-grid,.stack,.grid');
  if (!choices) return;
  const rect = choices.getBoundingClientRect(),
    bounds = visibleBounds();
  const transport = target.matches('.quick-transport');
  const headingTop = target.querySelector('h2')?.getBoundingClientRect().top ?? rect.top;
  const tooTall = rect.bottom - headingTop > bounds.bottom - bounds.top;
  const visible = tooTall
    ? headingTop <= bounds.top + 24 && rect.bottom > bounds.top + 60
    : rect.top >= bounds.top - 12 && rect.bottom <= bounds.bottom + 18;
  const firstAnswer = choices.querySelector('.carry');
  const canReadFirst = firstAnswer && firstAnswer.getBoundingClientRect().bottom <= bounds.bottom;
  const more = transport && (visible || canReadFirst) && rect.bottom > bounds.bottom + 8;
  const choicesVisible = visible && !more;
  const action = more ? '다른 방법 보기 ↓' : label;
  button.toggleAttribute('data-more', more);
  if (button.textContent !== action) button.textContent = action;
  if (choicesVisible && document.activeElement === button) focusPoint(choices.querySelector('button'));
  button.hidden = choicesVisible;
}

let hintFrame;

function scheduleStepHint() {
  if (hintFrame) return;
  hintFrame = requestAnimationFrame(() => {
    hintFrame = 0;
    const dock = document.querySelector('.quote-dock .dock-open');
    if (dock) {
      const priceVisible = fullyInView(document.querySelector('#reviewPrice'));
      dock.classList.toggle('price-visible', priceVisible);
      // Reuse the unused price slot only when the next check lies below
      // the usable viewport. Never push the consultation button down.
      const bar = dock.closest('.quote-dock');
      const next = priceVisible && bar?.querySelector('[data-check-jump]') &&
        document.querySelector('#reviewQuestions [data-check-shortcut]');
      // Ignore the button's padding. A clipped border alone must not repeat the cue.
      const cue = next && next.firstElementChild?.getBoundingClientRect();
      const below = cue && (cue.top + cue.bottom) / 2 > visibleBounds({ padded: false }).bottom;
      bar?.toggleAttribute('data-checks-below', Boolean(below && !isSideDock(bar)));
    }
    updateStepHint();
  });
}

export { alignDock, revealPendingQuestion, reviewAction, scheduleStepHint };
