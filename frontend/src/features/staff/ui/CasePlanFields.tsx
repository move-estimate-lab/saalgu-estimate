import { RideReply } from '../../plan/ui/RideReply';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { ReactNode } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { truck } from '@move-estimate-lab/quote-domain';
import { HomeSizeChoices } from '../../plan/ui/HomeSizeChoices';
import { ServiceChoices } from '../../plan/ui/ServiceChoices';
import { VanChoices } from '../../plan/ui/VanScope';
import {
  KitchenChoices,
  PickupTimeField,
} from '../../plan/ui/ScheduleFields';
import { vanScopeView } from '../../plan/van-plan';
import { kitchenPacking } from '../../../entities/plan/model/kitchen-packing';
import { staffLabels } from '../../../entities/plan/model/catalog';
import type { useCaseEditPanel } from '../hooks/useCaseEditPanel';
import { editScopeChoices } from '../../../entities/plan/services/edit-scope';
import { offersPickup } from '../../../entities/plan/model/van-trip';

type Props = { estimate: EstimateForm; plan: ReturnType<typeof useCaseEditPanel>['plan'] };

function PlanGroup({ label, value, children }: { label: string; value?: string; children: ReactNode }) {
  return (
    <details name="case-plan-field" className="sg:border-b sg:border-divider">
      <DisclosureSummary aria-label={label} className="sg:[&>span:last-child]:ml-0">
        <span>{label}</span>
        <span className="sg:ml-auto sg:text-note sg:text-muted">{value || '선택하기'}</span>
      </DisclosureSummary>
      <div className="sg:grid sg:gap-2 sg:pb-3">{children}</div>
    </details>
  );
}

export function CasePlanFields({ estimate, plan }: Props) {
  const scope = editScopeChoices(estimate);
  const packing = kitchenPacking.read(estimate);
  const van = estimate.size === truck;
  return (
    <div className="case-field-grid sg:grid sg:min-w-0 sg:gap-1">
      <PlanGroup label="집 크기" value={estimate.size}>
        <HomeSizeChoices
          estimate={estimate}
          onSelect={plan.selectSize}
        />
      </PlanGroup>
      <PlanGroup label="이사 방식" value={scope.value}>
        {van ? (
          <VanChoices scope={vanScopeView(estimate)} />
        ) : (
          <ServiceChoices choices={scope.cards} selected={scope.value} editing />
        )}
        <ServiceChoices
          choices={scope.extra}
          selected={scope.value}
          editing
        />
      </PlanGroup>
      {kitchenPacking.applies(estimate) && (
        <PlanGroup label="주방 짐·옷 포장" value={staffLabels[packing]}>
          <KitchenChoices data={estimate} />
        </PlanGroup>
      )}
      {van && hasStorage(estimate) && <RideReply estimate={estimate} mode="field" onSelect={plan.selectRide} />}
      {offersPickup(estimate) && !hasStorage(estimate) && (
        <PickupTimeField
          data={estimate}
          onTime={plan.updateTime}
          onRide={plan.selectRide}
        />
      )}
    </div>
  );
}
