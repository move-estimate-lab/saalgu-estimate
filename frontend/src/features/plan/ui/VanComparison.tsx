import { UpdatedValue } from '../../../shared/ui/UpdatedValue';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { Button } from '../../../shared/ui/Button';
import { PanelFrame } from '../../../shared/ui/PanelFrame';
import { toolBtn } from '../../../shared/ui/actions';
import { quoteDetails } from '../../quote/ui/CostBreakdown';
import type { vanComparisonView } from '../van-comparison-view';
import { VanOptionCard } from './VanOptionCard';

type View = ReturnType<typeof vanComparisonView>;

export function vanComparisonPanel(view: View) {
  const { result } = view;
  return (
    <>
      <PanelFrame.ToolBody>
        <section className="van-match sg:grid sg:gap-3 sg:[@media(max-height:540px)]:gap-2">
          {result ? (
            <section
              className="matched-rate sg:grid sg:gap-1 sg:border-b sg:border-divider sg:pb-2 sg:[@media(max-height:540px)]:gap-0 sg:[@media(max-height:540px)]:pb-0"
              aria-live="polite"
            >
              <details className="matched-detail">
                <DisclosureSummary className="sg:[@media(max-height:540px)]:py-0">
                  <span className="sg:flex sg:min-w-0 sg:flex-1 sg:flex-wrap sg:items-baseline sg:justify-between sg:gap-x-2">
                    <strong className="sg:text-[25px] sg:leading-tight sg:tabular-nums">
                      <UpdatedValue>{result.amount}</UpdatedValue>
                    </strong>
                    <span className="detail-label sg:text-note sg:text-accent">내역 보기</span>
                  </span>
                </DisclosureSummary>
                {quoteDetails(result.quote, false, result.candidate)}
              </details>
              <small className="rate-exclusion sg:text-note sg:text-muted sg:break-keep">
                {result.exclusions}
              </small>
              <div className="sg:flex sg:items-center sg:justify-between sg:gap-2">
                <span className="sg:text-note sg:font-action sg:text-muted">{result.basis}</span>
                {toolBtn(
                  'refineCompare',
                  result.cargoAction + ' ›',
                  view.path,
                  'rate-items sg:shrink-0 sg:pr-0',
                  'link',
                )}
              </div>
            </section>
          ) : (
            <h2 className="sg:m-0 sg:text-lg sg:font-label">짐을 어디까지 직접 옮기세요?</h2>
          )}
          <div
            className="match-choices sg:grid sg:gap-2 sg:[@media(max-height:540px)]:gap-1"
            role="group"
            aria-label="다른 운반 조건 비교"
          >
            {view.options.map((option) => (
              <VanOptionCard key={option.key} option={option} selected={option.selected} />
            ))}
          </div>
          {!view.path && toolBtn('allRates', '모든 방식과 금액 비교 ›', '', 'text-action', 'text')}
        </section>
      </PanelFrame.ToolBody>
      {result && (
        <PanelFrame.Footer>
          <Button
            variant="primary"
            className="go sg:w-full"
            data-tool={result.saved ? 'close' : 'applyService'}
            data-value={result.saved ? '' : result.option?.type}
            data-help={result.saved ? undefined : result.option?.help}
          >
            {result.action}
          </Button>
        </PanelFrame.Footer>
      )}
    </>
  );
}
