import type { caseEstimateCard } from '../adapter/active-record';
import { EstimateCard } from '../../review/ui/EstimateCard';
import { ExpandedInventory } from '../../review/ui/ExpandedInventory';
import { ReviewRoute } from '../../review/ui/ReviewRoute';
import type { RouteMaps } from '../../address/contracts/maps';
import type { StaffCase } from '../model/active-case';
import { CaseEditButton } from './CaseEditButton';
import { useCaseSession } from '../hooks/useCaseSession';
import { caseSectionView } from '../model/case-section';

export function CaseEstimateDocument({
  record,
  estimate,
  maps,
}: {
  record: StaffCase;
  estimate: ReturnType<typeof caseEstimateCard>;
  maps: RouteMaps;
}) {
  const session = useCaseSession();
  return (
    <article className="case-paper export-document sg:order-2 sg:min-w-0 sg:rounded-2xl sg:border sg:border-divider sg:border-t-[3px] sg:border-t-action sg:bg-surface sg:p-[clamp(16px,2.4vw,32px)] sg:min-[800px]:order-none sg:[&>.estimate-card]:m-0 sg:[&>.estimate-card]:border-0 sg:[&>.estimate-card]:p-0 sg:[&>.estimate-card]:shadow-none">
      <EstimateCard layout="wide" estimate={estimate}>
        <EstimateCard.Cost key={record.revision + record.viewVersion} />
        <EstimateCard.Answers title={null}>
          <EstimateCard.DocumentFacts />
          <ReviewRoute>
            {([0, 1] as const).map((index) => (
              <div
                className="case-sheet-section"
                data-section={caseSectionView({ kind: 'address', index }).key}
                key={index}
              >
                <EstimateCard.RouteStop index={index} onEdit={session.open} />
              </div>
            ))}
            <EstimateCard.SharedHelp />
            <EstimateCard.Map maps={maps} />
          </ReviewRoute>
          <div
            className="case-sheet-section sg:relative sg:min-h-12 sg:border-b sg:border-divider sg:py-2.5 sg:pe-12 sg:last:border-0"
            data-section="schedule"
          >
            <EstimateCard.Date />
            <EstimateCard.Storage />
            <CaseEditButton section="schedule" />
          </div>
          <div
            className="case-sheet-section sg:relative sg:min-h-12 sg:border-b sg:border-divider sg:py-2.5 sg:pe-12 sg:last:border-0"
            data-section="plan"
          >
            <EstimateCard.Plan />
            <CaseEditButton section="plan" />
          </div>
          <div
            className="case-sheet-section sg:relative sg:min-h-12 sg:border-b sg:border-divider sg:py-2.5 sg:pe-12 sg:last:border-0"
            data-section="inventory"
          >
            <EstimateCard.Inventory>
              <ExpandedInventory inventory={estimate.document} />
            </EstimateCard.Inventory>
            <CaseEditButton section="inventory" />
          </div>
        </EstimateCard.Answers>
      </EstimateCard>
    </article>
  );
}
