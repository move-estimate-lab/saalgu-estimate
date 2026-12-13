import { UpdatedValue } from '../../../shared/ui/UpdatedValue';
import { useId, useSyncExternalStore } from 'react';
import { band } from '@move-estimate-lab/quote-domain';
import { useEstimatePreview } from '../../../entities/quote/hooks/useEstimatePreview';
import { QuoteSpinner } from '../../quote/ui/QuoteSpinner';
import { Button } from '../../../shared/ui/Button';
import type { AnswerDraft } from '../model/answer-draft';

const priceCell =
  'sg:grid sg:min-h-touch sg:content-center sg:justify-items-start sg:leading-snug! sg:text-note sg:font-action';

export function AnswerPrice({ draft }: { draft: AnswerDraft }) {
  const { changes, data } = draft;
  useSyncExternalStore(changes.subscribe, changes.version);
  const { quote, status, retry } = useEstimatePreview(data);
  const amountId = useId();
  const amount = (
    <output
      id={amountId}
      aria-live="polite"
      className={
        quote.rangeOnly
          ? 'sg:text-base sg:font-label sg:text-ink'
          : 'sg:text-ink sg:whitespace-nowrap sg:text-[20px] sg:max-[359px]:text-[17px] sg:font-label sg:tabular-nums'
      }
    >
      <UpdatedValue>{band(quote)}</UpdatedValue>
    </output>
  );

  // Let the whole amount retry. Adding another touch target above it
  // would push the active field under the footer while typing.
  if (status === 'error') {
    return (
      <Button
        type="button"
        variant="link"
        className={priceCell + ' sg:border-0! sg:p-0!'}
        aria-label="예상액 다시 확인"
        aria-describedby={amountId}
        onClick={retry}
      >
        <span>예상액 다시 확인</span>
        {amount}
      </Button>
    );
  }
  return (
    <div className={priceCell}>
      <span className="sg:inline-flex sg:items-center sg:gap-1.5">
        예상 비용
        <QuoteSpinner pending={status === 'pending'} />
      </span>
      {amount}
    </div>
  );
}
