import { UpdatedValue } from '../../../shared/ui/UpdatedValue';
import { QuoteSpinner } from '../../quote/ui/QuoteSpinner';
import { Button } from '../../../shared/ui/Button';
import { useInventoryQuote } from '../hooks/useInventoryQuote';
import type { InventoryTarget } from '../../../entities/inventory/model/types';

export function InventoryQuote({ target, mode }: { target: InventoryTarget; mode: 'work' | 'answer' | 'list' }) {
  const { valid, summary, status, retry } = useInventoryQuote(target, mode === 'answer');
  if (mode === 'work' && summary.rangeOnly)
    return (
      <small className="sg:col-span-full sg:text-note sg:text-muted">기사님께 요청한 작업비는 별도예요.</small>
    );
  const showRetry = valid && status === 'error';
  return (
    <>
      {showRetry ? (
        <Button
          variant="link"
          type="button"
          size="compact"
          className="quote-retry sg:row-span-2 sg:self-center sg:justify-self-start sg:px-0!"
          data-retry-quote="inventory"
          onClick={retry}
        >
          예상액 다시 확인
        </Button>
      ) : (
        <span>{valid ? summary.label : '예상 비용'}</span>
      )}
      <b className="sg:inline-flex sg:items-center sg:gap-1.5 sg:whitespace-nowrap sg:text-[21px] sg:font-label sg:tabular-nums">
        <QuoteSpinner pending={valid && status === 'pending'} />
        {valid && status === 'pending' && <span className="quote-status sg:sr-only">예상액 확인 중</span>}
        {valid ? <UpdatedValue>{summary.amount}</UpdatedValue> : <span aria-label="수량 확인 전">—</span>}
      </b>
      <small
        className={
          'sg:min-h-[1.4em] sg:text-[14px] sg:font-normal sg:leading-[1.4] sg:text-muted ' +
          (showRetry ? 'sg:col-start-2 sg:text-end' : 'sg:col-span-full')
        }
      >
        {valid && summary.note}
        {valid && status === 'offline' && (
          <span className="quote-status">{summary.note && ' · '}오프라인 예상액</span>
        )}
      </small>
    </>
  );
}
