import { PlanFacts } from './PlanFacts';
import { hint } from '../../../shared/ui/actions';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { lines } from '../../../shared/ui/lines';
import { CargoRows } from '../../../entities/inventory/ui/CargoRows';
import type { savedEstimateDetails } from '../adapter/conditions';

export function PlanSummary({ summary }: { summary: ReturnType<typeof savedEstimateDetails> }) {
  return (
    <>
      {hint(summary.label)}
      {summary.basis && hint(summary.basis)}
      {summary.route.length > 0 && (
        <p className="saved-route sg:my-2 sg:text-note sg:leading-[1.55] sg:text-muted sg:[overflow-wrap:anywhere]">
          {lines(summary.route, '→ ')}
        </p>
      )}
      <details className="plan-detail sg:my-2 sg:min-w-0">
        <DisclosureSummary variant="muted">조건 자세히 보기</DisclosureSummary>
        <PlanFacts rows={summary.facts} />
        {summary.cargo.length > 0 && <CargoRows items={summary.cargo} />}
      </details>
    </>
  );
}
