import { tariffText } from '../../../entities/quote/model/tariff-text';
import { TextInput } from '../../../shared/ui/TextInput';
import { Button } from '../../../shared/ui/Button';
import { distanceInput } from '../services/distance-input';
import { compareRoadDistance } from '../services/road-comparison';
import { recordedDistance, regionalEndpoints } from '@move-estimate-lab/quote-domain';
import { estimate } from '../../../entities/quote/preview';
import { hint, toolBtn } from '../../../shared/ui/actions';
import { textValue } from '../../../shared/model/text';
function roadComparison(data) {
  const comparison = compareRoadDistance(data, estimate);
  if (!comparison) return '';
  const { rows, total, difference } = comparison;
  return (
    <section className="road-comparison price-card sg:mb-5 sg:border-0 sg:border-b sg:border-solid sg:border-divider sg:pb-4">
      <h3 className="sg:m-0 sg:mb-2.5 sg:text-[18px] sg:font-label sg:leading-snug">
        {'거리별 '}
        {total ? '예상 비용' : '거리 추가비'}
      </h3>
      {rows.map(row => <div key={row.label} className="charge sg:flex sg:items-baseline sg:justify-between sg:gap-3 sg:py-2 sg:[&>b]:whitespace-nowrap sg:[&>b]:tabular-nums"><span>{row.label} 약 {row.km}km</span><b>{row.amount}</b></div>)}
      {difference && hint(difference)}
    </section>
  );
}
function distancePanel(x, hasRoute) {
  return (
    <>
      {roadComparison(x)}
      {distanceControls(x, hasRoute)}
      <small className="geo-credit sg:mt-2.5 sg:block sg:text-xs sg:text-muted sg:[&_a]:text-inherit">
        {'지역 대표 좌표 © '}
        <a href="https://www.geonames.org/" target="_blank" rel="noopener">
          GeoNames
        </a>
        {' · '}
        <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">
          CC BY 4.0
        </a>
        {' · 가공'}
      </small>
    </>
  );
}
function distanceControls(x, hasRoute) {
  const points = regionalEndpoints(x);
  const regional = points ? (
    <section className="road-choice">
      <h3 className="sg:m-0 sg:mb-2.5 sg:text-[18px] sg:font-label sg:leading-snug">지역 간 도로 거리로 계산</h3>
      <p className="sg:my-2 sg:text-base sg:font-label sg:text-ink">{textValue(points.map((point) => point.label).join(' → '))}</p>
      {toolBtn('regionalRoad', <span aria-live="polite">도로 거리 반영</span>, '', 'go sg:mt-4 sg:w-full', 'primary')}
    </section>
  ) : (
    ''
  );
  const map = hasRoute
    ? toolBtn('showRoute', '입력한 위치로 지도 경로 찾기 ›', '', 'text-action', "text")
    : '';
  return (
    <>
      {regional}
      {map}
      <section className="manual-distance sg:not-first:mt-4 sg:not-first:border-t sg:not-first:border-solid sg:not-first:border-divider sg:not-first:pt-5">
        <h3 className="sg:m-0 sg:mb-2.5 sg:text-[18px] sg:font-label sg:leading-snug">거리 직접 입력</h3>
        {distanceForm(x)}
      </section>
    </>
  );
}
function distanceForm(x) {
  const km = recordedDistance(x);
  return x.a0 && x.a1 ? (
    <>
      <form id="kmForm" className="sg:group sg:m-0 sg:grid sg:grid-cols-[minmax(0,1fr)_auto] sg:items-center sg:gap-2.5">
        <label className="sg:relative sg:m-0 sg:min-w-0">
          <span className="sr">예상 거리 (km)</span>
          <TextInput className="sg:m-0 sg:pr-11"
            name="km"
            type="number"
            inputMode="decimal"
            aria-describedby="kmIssue"
            min={distanceInput.min}
            max={distanceInput.max}
            step={distanceInput.step}
            placeholder="예) 15"
            defaultValue={textValue(km?.km ?? '')}
          />
          <span aria-hidden="true" className="sg:pointer-events-none sg:absolute sg:inset-y-0 sg:right-3 sg:flex sg:items-center sg:text-muted">km</span>
        </label>
        <Button variant={"primary"} className="primary-action">거리 반영</Button>
        <small id="kmIssue" role="alert" className="sg:col-span-full sg:text-[14px] sg:leading-normal sg:text-error sg:empty:hidden" />
      </form>
      {hint(tariffText.distance.rule)}
    </>
  ) : (
    hint('출발지·도착지 입력 후 계산')
  );
}
export { roadComparison, distancePanel };
