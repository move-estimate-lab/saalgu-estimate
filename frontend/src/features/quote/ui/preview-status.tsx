import { band } from '@move-estimate-lab/quote-domain';
import type { Preview } from '../../../entities/quote/contracts/preview';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { Button } from '../../../shared/ui/Button';

export type PreviewState = 'ready' | 'pending' | 'failed' | 'offline';

type Props =
  | { layout: 'summary'; status: 'failed' | 'offline' }
  | { layout?: 'dock'; status: 'failed' | 'offline'; quote: Preview | null };

export function PreviewRecovery(props: Props) {
  const { status } = props;
  const compact = props.layout === 'summary';
  const quote = compact ? null : props.quote;
  // A short dock has a single slot beside the conversation action.
  // Keep the provisional price in that slot when there is no space for both buttons.
  const amount = quote && !quote.rangeOnly && (
    <strong className="sg:hidden sg:font-label sg:text-ink sg:tabular-nums sg:@max-[15rem]/amount:block">
      {band(quote)}
    </strong>
  );
  if (status === 'offline' && compact) return <small className="sg:text-note sg:text-muted">오프라인</small>;
  if (status === 'offline')
    return <small className="quote-retry sg:text-note sg:text-muted">{amount}오프라인 예상액</small>;
  return (
    <Button
      variant="link"
      type="button"
      size="compact"
      aria-label="예상액 다시 확인"
      data-retry-quote="page"
      className="quote-retry sg:flex sg:min-w-touch sg:shrink-0 sg:flex-col sg:items-start sg:justify-center sg:px-0! sg:leading-snug"
    >
      {amount}
      <span className="sg:flex sg:w-full sg:justify-center sg:items-center sg:gap-1 sg:text-note sg:font-action sg:[&_svg]:size-4">
        {compact ? (
          <>
            <span className="sg:@min-[18rem]/estimate:hidden">재시도</span>
            <span className="sg:hidden sg:items-center sg:gap-1 sg:@min-[18rem]/estimate:flex">
              <ActionIcon name="refresh" />
              다시 확인
            </span>
          </>
        ) : (
          <>
            <ActionIcon name="refresh" />
            예상액 다시 확인
          </>
        )}
      </span>
    </Button>
  );
}
