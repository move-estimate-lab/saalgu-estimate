import { UpdatedValue } from '../../../shared/ui/UpdatedValue';
import { QuoteSpinner } from './QuoteSpinner';
import type { compactPriceSummary } from '../services/compact-price';

export function CompactPrice({
  summary,
  schedule,
  pending,
}: {
  summary: ReturnType<typeof compactPriceSummary>;
  schedule: boolean;
  pending: boolean;
}) {
  return (
    <span
      className={
        'compact-price sg:flex sg:min-w-0 sg:flex-col sg:items-start sg:gap-0.5 sg:leading-[1.35] sg:[&_small]:text-[14px] sg:[&_small]:text-muted' +
        (schedule ? ' schedule-price' : '')
      }
    >
      <b
        data-fixed={summary.fixed}
        className="sg:data-[fixed=true]:before:content-['고정_'] sg:text-[18px] sg:font-[var(--weight-price)] sg:text-ink sg:before:content-['예상_'] sg:before:text-note sg:before:font-label sg:max-[360px]:text-[16px] sg:max-[360px]:before:text-[13px]"
      >
        <span className="dock-amount sg:whitespace-nowrap sg:tracking-[-.035em] sg:max-[359px]:gap-0.5 sg:tabular-nums sg:inline-flex sg:items-baseline sg:gap-1">
          <UpdatedValue>{summary.amount}</UpdatedValue>
          <span
            className="sg:relative sg:inline-grid sg:size-3 sg:self-center sg:place-items-center"
            aria-hidden="true"
          >
            <QuoteSpinner pending={pending} />
            {!pending && <span className="sg:absolute sg:text-accent sg:after:content-['›']" />}
          </span>
        </span>
      </b>
      {summary.persistBasis ? (
        <small aria-live="polite" className="sg:grid sg:leading-snug">
          <span>{summary.basis}</span>
          {summary.exclusion && <span>{summary.exclusion}</span>}
        </small>
      ) : (
        <small className="dock-basis" aria-live="polite" data-basis={summary.basis}>
          {summary.basis}
        </small>
      )}
    </span>
  );
}
