import type { StopView } from '../adapter/stop-view';
import { StopLocationField } from './StopLocationField';
import { AddressAlternatives, AddressSearchTrigger } from './AddressEntryActions';
import { Button } from '../../../shared/ui/Button';
import { go } from '../../navigation/ui/QuestionControls';
import { link } from '../../shell/ui/base';
import { routeTransportLabel } from '../../../entities/address/model/route-labels';
import { movingIllustration } from '../../shell/ui/art';
import { helperField } from './CarryHelp';
import { LiveRegion } from '../../../shared/ui/LiveRegion';

function routeHeading(title, illustration = 'destination') {
  return (
    <h1 className="scene-title sg:m-0 sg:text-[length:var(--question-size)] sg:@max-[14rem]/form-page:text-[1.125rem] sg:@max-[14rem]/form-page:[&>svg]:hidden sg:leading-[1.34] sg:font-[var(--weight-question)] sg:text-ink sg:flex sg:items-center sg:justify-between sg:gap-2.5 sg:mb-2.5 sg:[&>svg]:w-14 sg:[&>svg]:shrink-0">
      <span className="sg:min-w-0 sg:text-balance sg:break-keep sg:[overflow-wrap:anywhere]">{title}</span>
      {movingIllustration(illustration)}
    </h1>
  );
}

function pendingDestination({ estimate, deferred }: StopView) {
  return (
    <>
      <section className="address-entry pending-destination sg:rounded-[6px_20px_20px_20px] sg:bg-surface sg:px-[var(--panel-pad,18px)] sg:py-[18px]">
        {routeHeading('도착지는 나중에 정할게요')}
        <StopLocationField field="area" value={estimate.area} />
        {!deferred.askBuilding ? (
          ''
        ) : (
          <Button variant="accent" size="compact" data-act="regionBuilding" className="region-building sg:my-2 sg:w-full" hidden={!estimate.area}>
            층수·운반 방법은 알아요 ›
          </Button>
        )}
        {link('pending', '도착지 주소 입력하기')}
        {deferred.askHelp ? helperField(estimate, 1, 'data-field') : ''}
      </section>
      <LiveRegion>
        <div id="tail">
          {go(deferred.next)}
        </div>
      </LiveRegion>
    </>
  );
}

function addressEntry({index, street}: StopView) {
  const destination = index === 1;
  const title = street.title;
  return (
    <section className="address-entry sg:rounded-[6px_20px_20px_20px] sg:bg-surface sg:px-[var(--panel-pad,18px)] sg:py-[18px]">
      {routeHeading(title, destination ? 'destination' : 'origin')}
      <div className="sg:grid sg:min-w-0 sg:gap-2">
        <AddressSearchTrigger address={street.saved} />
        <AddressAlternatives destination={destination} />
      </div>
    </section>
  );
}

export { routeHeading, pendingDestination, addressEntry };
