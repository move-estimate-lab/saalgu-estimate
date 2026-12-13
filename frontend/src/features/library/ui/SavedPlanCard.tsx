import { PreparationCue } from '../../consultation/ui/PreparationCue';
import { Button } from '../../../shared/ui/Button';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { optionPrices } from '../../quote/ui/CostBreakdown';
import type { SavedCard } from '../adapter/saved-card';
import { PlanSummary } from './PlanSummary';

export function SavedPlanCard({ card, canCompare }: { card: SavedCard; canCompare: boolean }) {
  const { heading, preparation } = card;
  return (
    <article className="saved-item sg:min-w-0 sg:scroll-mt-16 sg:focus:outline-none sg:focus-visible:outline-2 sg:focus-visible:outline-offset-1 sg:focus-visible:outline-focus sg:rounded-control sg:border sg:border-solid sg:border-divider sg:bg-surface sg:px-3.5 sg:pt-1 sg:pb-3.5">
      <div className="sg:flex sg:items-center sg:justify-between sg:gap-1">
        <small className="sg:text-muted">
          {card.timestamp} · {heading.status}
        </small>
        <Button
          variant="text"
          type="button"
          className="sg:-mr-2 sg:min-w-touch"
          data-tool="forget"
          data-value={card.id}
        >
          삭제
        </Button>
      </div>
      <h3 className="sg:m-0 sg:text-[20px] sg:font-semibold sg:leading-snug sg:break-keep">{heading.title}</h3>
      {heading.detail && <p className="sg:my-1 sg:truncate sg:text-base sg:font-action">{heading.detail}</p>}
      {heading.retained && (
        <p className="sg:mt-2 sg:mb-1 sg:rounded-md sg:bg-paper sg:px-2.5 sg:py-2 sg:text-note sg:leading-relaxed sg:break-keep">
          {heading.retained}
        </p>
      )}
      {preparation && preparation.count > 0 && (
        <p className="sg:my-2 sg:break-keep sg:text-note sg:leading-relaxed sg:text-muted">
          <strong className="sg:font-label sg:text-ink">확인할 항목 {preparation.count}개</strong>
          <PreparationCue task={preparation.next} />
        </p>
      )}
      {card.options && (
        <details>
          <DisclosureSummary variant="muted">저장한 금액 보기</DisclosureSummary>
          {optionPrices(card.options)}
        </details>
      )}
      <PlanSummary summary={card.summary} />
      <div
        className={
          'plan-actions sg:mt-3 sg:grid sg:gap-1.5 sg:[&>button]:min-w-0 sg:[&>button]:px-1 sg:[&>button]:break-keep ' +
          (canCompare ? 'sg:grid-cols-[1fr_1.12fr_1fr]' : 'sg:grid-cols-2')
        }
      >
        <Button type="button" variant="accent" size="compact" data-tool="restore" data-value={card.id}>
          불러오기
        </Button>
        {canCompare && (
          <Button type="button" variant="secondary" size="compact" data-tool="side" data-value={card.id}>
            나란히 비교
          </Button>
        )}
        <Button type="button" variant="secondary" size="compact" data-tool="exportQuote" data-value={card.id}>
          PDF 공유
        </Button>
      </div>
    </article>
  );
}
