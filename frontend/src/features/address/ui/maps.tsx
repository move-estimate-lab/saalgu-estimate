import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import type { RouteMaps } from '../contracts/maps';
import { DirectionsActions } from './DirectionsActions';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { complexName } from '../../../entities/address/model/place';
import { movingIllustration } from '../../shell/ui/art';
import { textValue } from '../../../shared/model/text';
import { routeDistanceLabel } from '../services/route-distance';
import { btn } from '../../shell/ui/base';

function routePreview(data: EstimateForm, maps: RouteMaps) {
  const ready =
    data.a0 && data.a1 && !data.a0.startsWith(complexName) && !data.a1.startsWith(complexName);
  if (!ready) return '';
  const addresses = { origin: data.a0, destination: data.a1 };
  return (
    <details className="route-panel sg:mt-2 sg:border-0 sg:p-0">
      <DisclosureSummary className="sg:flex sg:min-h-touch sg:items-center sg:gap-2.5 sg:rounded-control sg:bg-paper sg:px-3 sg:py-2.5 sg:text-base sg:font-label sg:text-ink sg:[&>svg]:h-auto sg:[&>svg]:w-11 sg:[&>svg]:shrink-0">
        {movingIllustration('destination')}
        <span>
          지도에서 경로 보기<small id="routeDistance" className="sg:block sg:text-[14px] sg:leading-normal sg:font-normal sg:text-muted">{textValue(routeDistanceLabel(data))}</small>
        </span>
      </DisclosureSummary>
      {btn('map', <span aria-live="polite">예상 경로 보기</span>, 'wide sg:mt-3 sg:w-full', 'accent')}
      <div id="mapStatus" role="status" className="sg:mt-2.5 sg:break-keep sg:text-note sg:text-muted sg:empty:m-0" />
      <div id="map" className="sg:[&.visible-map]:isolate sg:[&.visible-map]:my-2.5 sg:[&.visible-map]:h-[270px] sg:[&.visible-map]:overflow-hidden sg:[&.visible-map]:rounded-control" />
      <DirectionsActions key={JSON.stringify([data.a0, data.a1])} maps={maps} addresses={addresses} />
    </details>
  );
}

export { routePreview };
