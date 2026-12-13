import { names } from '@move-estimate-lab/quote-domain';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { Button } from '../../../shared/ui/Button';
import { DockAction } from '../../../shared/ui/DockAction';
import { AddressAlternatives, AddressSearchTrigger } from './AddressEntryActions';
import { UnitAddressField } from './AddressFields';

export function RouteStopEditor({ estimate, index }: { estimate: EstimateForm; index: StopNumber }) {
  const street = estimate[`a${index}`];
  const deferred = index === 0 ? estimate.originPending : estimate.pending;
  return (
    <section aria-labelledby="route-stop-title" className="sg:grid sg:gap-4">
      <h1 id="route-stop-title" tabIndex={-1} className="sg:m-0 sg:text-[23px] sg:font-label">{names[index]} 주소</h1>
      <div className="sg:grid sg:gap-3 sg:rounded-2xl sg:bg-surface sg:p-4">
        <div className="address-entry sg:grid sg:gap-1">
          <AddressSearchTrigger address={street || (deferred ? '주소 미정' : undefined)} />
          <AddressAlternatives destination={index === 1} layout="inline" showDefer={!deferred} />
        </div>
        {street && !deferred && <UnitAddressField key={street} data={estimate} i={index}
          attributes={{'data-field':'detail' + index, 'data-unit-address':''}} />}
      </div>
      <DockAction command="saveRouteStop">
        <Button type="button" variant="primary" className="go sg:w-full" data-act="saveRouteStop">저장</Button>
      </DockAction>
    </section>
  );
}
