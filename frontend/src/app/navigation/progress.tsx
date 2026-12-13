import { stage } from '../../features/navigation/model/stages';
import { currentConversation } from './current-conversation';
import { d } from '../../features/estimate/model/draft';
import { vanFlowState } from '../../features/navigation/model/van-position';
import { questionFlow } from '../../features/navigation/model/question-flow';
import { renderContent } from '../../shared/ui/root';
import { reduceMotion } from '../../features/shell/controller/reading-position';
import { questionProgress } from '../../features/navigation/services/itinerary';

// The header is recreated between questions. Animate only the changed strip,
// leaving the accessible step count and the actual bar geometry up to date.
let displayedProgress;

function paintProgress(bar, progress) {
  const { units, filled } = progress;
  const before = displayedProgress
    ? Math.round((displayedProgress.filled / displayedProgress.units) * units)
    : filled;
  displayedProgress = progress;
  renderContent(
    bar,
    Array.from(
      {
        length: units,
      },
      (_, i) => <i key={i} className={i < filled ? "on sg:h-1 sg:flex-1 sg:bg-focus" : "sg:h-1 sg:flex-1 sg:bg-divider"} />,
    ),
  );
  if (reduceMotion.matches || !bar.animate || before === filled) return;
  const growing = filled > before;
  const colors = growing ? ['var(--line)', 'var(--fruit)'] : ['var(--fruit)', 'var(--line)'];
  for (let i = 0; i < Math.abs(filled - before); i++) {
    const cell = bar.children[growing ? before + i : before - i - 1];
    cell.animate(
      {
        backgroundColor: colors,
      },
      {
        duration: 100,
        delay: (100 * i) / Math.abs(filled - before),
        fill: 'backwards',
      },
    );
  }
}

function refreshQuestionProgress() {
  const main = document.querySelector('#app main[data-step]');
  const caption = main?.querySelector(':scope > em');
  const bar = document.querySelector('#app .question-progress');
  if (!caption || !bar) return;
  const { turn, progress: question } = currentConversation();
  // Editing is a detour. Keep the original position even across redraws,
  // nested dialogs and reloads. Older saved edits have no progress snapshot.
  const progress = questionFlow.edit
    ? questionFlow.edit.progress
    : questionProgress(d, !!vanFlowState.step || questionFlow.step === stage.review, question);
  // The bar belongs to the interrupted question. Its step number would label the wrong answer here.
  const text = questionFlow.edit
    ? question.title + ' 수정 중'
    : turn === 'size' ? '이사 견적'
    : progress ? progress.label + '　' + question.title : question.title;
  if (
    caption.textContent === text &&
    displayedProgress?.filled === progress?.filled &&
    displayedProgress?.units === progress?.units
  )
    return;
  caption.textContent = text;
  if (progress) paintProgress(bar, progress);
}

export { displayedProgress, refreshQuestionProgress };
