import { useId, useSyncExternalStore } from 'react';
import { BoxCountField } from './BoxCountField';
import {
  boxCountValue,
  largeItemAnswers,
  looseItemAnswers,
  looseItemQuestion,
  largeItemQuestion,
  packingAnswerLabel,
  type PackingAnswerField,
} from '../../../entities/inventory/model/packing-check';
import { Button } from '../../../shared/ui/Button';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { resumePackingList, returnToItemPicker } from '../controller/packing-reminder';
import { useInventoryDraft } from '../hooks/useInventoryDraft';

export function PackingSavePrompt({ field }: { field: PackingAnswerField }) {
  const { packing: packingDraft } = useInventoryDraft();
  const estimate = useSyncExternalStore(packingDraft.subscribe, packingDraft.read);
  const countId = useId();
  const showCount =
    field === 'looseItemStatus' &&
    (estimate.looseItemStatus === '있어요' || estimate.looseItemStatus === '없어요');
  const large = field === 'largeItemStatus';
  const question = large ? largeItemQuestion(estimate) : looseItemQuestion;
  const answers = large ? largeItemAnswers : looseItemAnswers;
  return (
    <section data-save-reminder="" aria-labelledby="packing-save-question" className="sg:grid sg:gap-4">
      <h3 id="packing-save-question" tabIndex={-1} className="sg:m-0 sg:text-[19px] sg:leading-snug sg:font-label">
        {question}
      </h3>
      <div className={large ? 'sg:grid sg:gap-2' : 'sg:grid sg:grid-cols-[1fr_1fr_1.25fr] sg:gap-2'}>
        {answers.map((answer) =>
          field === 'looseItemStatus' && answer === '있어요' ? (
            <OptionButton
              key={answer}
              type="button"
              variant="quick"
              className="sg:text-note!"
              aria-pressed={estimate.looseItemStatus === answer}
              aria-expanded={showCount}
              aria-controls={showCount ? countId : undefined}
              onClick={() => packingDraft.answer('looseItemStatus', answer)}
            >
              {answer}
            </OptionButton>
          ) : (
            <OptionButton
              key={answer}
              type="button"
              variant="quick"
              className="sg:text-note!"
              aria-pressed={estimate[field] === answer}
              data-tool="confirmItems"
              data-packing-field={field}
              data-value={answer}
            >
              {packingAnswerLabel(field, answer, estimate)}
            </OptionButton>
          ),
        )}
      </div>
      {showCount && (
        <div id={countId} className="sg:grid sg:gap-2">
          <BoxCountField count={boxCountValue(estimate)} onChange={packingDraft.setBoxCount} />
        </div>
      )}
    </section>
  );
}

export function PackingPromptAction({ field }: { field: PackingAnswerField }) {
  const { packing: packingDraft } = useInventoryDraft();
  const estimate = useSyncExternalStore(packingDraft.subscribe, packingDraft.read);
  const large = field === 'largeItemStatus';
  if (!large && (estimate.looseItemStatus === '있어요' || estimate.looseItemStatus === '없어요')) {
    return (
      <Button
        type="button"
        className="go sg:w-full"
        variant="primary"
        data-tool="confirmItems"
        data-packing-field={field}
        data-value={estimate.looseItemStatus}
      >
        저장
      </Button>
    );
  }
  return (
    <Button
      type="button"
      className="sg:w-full"
      variant="secondary"
      onClick={(event) => {
        const panel = event.currentTarget.closest('dialog');
        if (panel) (large ? returnToItemPicker : resumePackingList)(panel, packingDraft);
      }}
    >
      {large ? '짐 더 담기' : '목록으로 돌아가기'}
    </Button>
  );
}
