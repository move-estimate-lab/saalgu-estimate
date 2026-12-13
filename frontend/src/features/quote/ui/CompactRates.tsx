import { UpdatedValue } from '../../../shared/ui/UpdatedValue';
import type { comparisonAmounts } from '../services/compact-price';
import { QuoteSpinner } from './QuoteSpinner';

export function CompactRates({ rates, pending }: {
  rates: ReturnType<typeof comparisonAmounts>;
  pending: boolean;
}) {
  return (
    <span className="sg:grid sg:w-full sg:min-w-0 sg:grid-cols-[auto_minmax(0,1fr)_12px] sg:items-center sg:gap-x-1 sg:leading-[16px] sg:text-[13px] sg:@min-[12rem]/amount:text-note sg:tabular-nums" data-compact-rates="">
      {rates.map(({ label, amount }) => (
        <span key={label} className="sg:col-span-2 sg:grid sg:grid-cols-subgrid sg:items-baseline">
          <span className="sg:font-action">{label}</span>
          <strong className="sg:text-end sg:font-label sg:tracking-[-.02em] sg:text-ink">
            <UpdatedValue>{amount}</UpdatedValue>
          </strong>
        </span>
      ))}
      <span aria-hidden="true" className="sg:relative sg:col-start-3 sg:row-start-2 sg:inline-grid sg:place-items-center">
        <QuoteSpinner pending={pending} />
        {!pending && <span className="sg:absolute sg:text-accent sg:text-base">›</span>}
      </span>
    </span>
  );
}
