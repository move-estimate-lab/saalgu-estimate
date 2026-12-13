import { PanelFrame } from '../../../shared/ui/PanelFrame';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { inventoryQuantity } from '../../../entities/inventory/model/quantity';
import { hint, toolBtn } from '../../../shared/ui/actions';
import { carryComparisonOptions, packingOptions, pendingSurchargeLabel } from '../services/comparison';
import { estimate } from '../../../entities/quote/preview';
import {
  band,
  serviceOption,
  unknown,
  truck,
  serviceLabel,
  money,
  homeCarry,
} from '@move-estimate-lab/quote-domain';
import { pictogram } from '../../shell/ui/art';
import { readSelection } from '@move-estimate-lab/quote-domain/selection';
import { selectedVanOption } from '../../../entities/plan/model/van-options';
import { estimateWithHelp } from '../../../entities/quote/model/alternatives';
import { textValue } from '../../../shared/model/text';
import { comparisonBasis, comparisonServiceLabel, roles } from '../services/rate-options';
import { ComparisonCard } from './ComparisonCard';
import { comparisonCharge } from './ComparisonCharge';
import { storageNote } from './PriceLabels';
import { Fragment } from 'react';
import { packingPriceLabel } from '../../../entities/plan/services/packing-price';

function invalidStoragePanel(problem) {
  return (
    <>
      {hint(problem)}
      <div className="sg:grid sg:gap-2">
        {toolBtn('calendar', '맡기는 날별 비용 비교', 'rates', '', 'secondary')}
        {toolBtn('close', '두 날짜 수정하기', '', '', 'link')}
      </div>
    </>
  );
}

function packingComparison(options, recommended) {
  const rows = options.map(({ staff, quote, active, label }, _index4) => {
    return (
      <ComparisonCard.Rate
        grouped
        key={_index4}
        data-tool="applyService"
        data-value="포장이사"
        data-staff={staff}
        aria-pressed={active}
      >
        <b>{label}</b>
        <strong>{band(quote)}</strong>
        <ComparisonCard.Action>
          {active ? (
            <>
              <span aria-hidden="true">✓</span>
              <span className="sr">현재 선택</span>
            </>
          ) : (
            '선택'
          )}
        </ComparisonCard.Action>
      </ComparisonCard.Rate>
    );
  });
  return (
    <ComparisonCard recommended={recommended} grouped>
      <ComparisonCard.Heading>
        {pictogram('포장이사')}
        <b>포장이사 · 새집 정리 포함</b>
      </ComparisonCard.Heading>
      {rows}
    </ComparisonCard>
  );
}

function carryComparison(data, recommended, preview = false, previewKey = '') {
  const rows = carryComparisonOptions(data, preview, previewKey, estimateWithHelp);
  return (
    <ComparisonCard recommended={recommended} grouped>
      <ComparisonCard.Heading>
        {pictogram('일반이사')}
        <b>집 안 운반 · 포장은 직접</b>
      </ComparisonCard.Heading>
      {rows.map(({ answer, label, selected, command, value, actionLabel, quote }) => (
        <ComparisonCard.Rate
          grouped
          key={answer}
          aria-pressed={selected}
          data-tool={command}
          data-value={value}
          data-help={answer}
        >
          <b>{label}</b>
          <strong>{band(quote)}</strong>
          <ComparisonCard.Action>{actionLabel}</ComparisonCard.Action>
          {answer === '없음' ? <small>추가 인력 1명 포함</small> : ''}
        </ComparisonCard.Rate>
      ))}
      {hint('설치비 별도')}
    </ComparisonCard>
  );
}

function comparePanel(x, { path, choosingService, previewVan, previewKey, offerUndecided }) {
  const recommended = path.split('/').at(-1);
  const activeScope = readSelection(x).packing || x.type;
  const firstType = recommended || (!choosingService && activeScope);
  const current = estimate(x);
  const packing = packingOptions(x, estimate);
  // A vehicle-only quote omits carry charges that still matter for door-to-door options.
  const extras = pendingSurchargeLabel(serviceOption(x, '반포장이사'));
  return (
    <>
      <PanelFrame.ToolBody>
        <div className="compare-lead sg:mb-2 sg:text-note sg:leading-snug sg:text-muted sg:[@media(max-height:540px)]:mb-1">
          <div className="sg:flex sg:flex-wrap sg:items-center sg:justify-between sg:gap-x-2">
            <span>{textValue(comparisonBasis(x, current))}</span>
            {x.size === unknown &&
              toolBtn(
                'refineCompare',
                x.inventory?.length
                  ? '입력한 짐 ' + inventoryQuantity(x.inventory) + '개만 반영 · 수정 ›'
                  : '짐으로 금액 좁히기 ›',
                path,
                'compare-direct sg:px-0! sg:text-note!',
                'link',
              )}
          </div>
          {extras && <div>{textValue(extras)}</div>}
        </div>
        {(x.size === truck
          ? ['단순 운송', '일반이사', '포장이사', '반포장이사']
          : Object.keys(roles).filter((type) => type !== '보관이사')
        )
          .sort((a, b) => Number(b === firstType) - Number(a === firstType))
          .map((type, _index6) => {
            if (x.size === truck && type === '일반이사')
              return carryComparison(x, type === recommended, previewVan, previewKey);
            if (type === '포장이사') return packingComparison(packing, type === recommended);
            const q = serviceOption(x, type),
              delta = q.low - current.low;
            const previewVehicle = x.size === truck && type === '단순 운송' && previewVan;
            const fixed = type === activeScope && !choosingService && !previewVehicle;
            return (
              <ComparisonCard key={_index6} recommended={type === recommended}>
                {comparisonCharge(
                  {
                    type,
                    fixed,
                    previewVehicle,
                    selected: (previewKey || selectedVanOption(x)?.key) === 'vehicle',
                  },
                  <>
                    {pictogram(type)}
                    <b>{comparisonServiceLabel(x, type)}</b>
                    <strong>{band(q)}</strong>
                  </>,
                )}
                {storageNote(type, q)}
                {type === '반포장이사'
                  ? hint('포장은 맡기고 새집 정리는 직접 해요.')
                  : type === '일반이사'
                    ? hint('직접 포장하면 집 안까지 옮겨요.')
                    : type === '단순 운송'
                      ? hint('차까지 직접 옮기고 함께 실어요.')
                      : ''}
                {type === activeScope ? (
                  <small
                    className={
                      previewVehicle && previewKey && previewKey !== 'vehicle' ? 'original-rate' : 'current-rate'
                    }
                  >
                    현재 선택
                  </small>
                ) : !current.rangeOnly && delta ? (
                  hint(
                    '최저액은 ' +
                      serviceLabel(x) +
                      '보다 ' +
                      money(Math.abs(delta)) +
                      (delta > 0 ? ' 높아요' : ' 낮아요'),
                  )
                ) : (
                  ''
                )}
              </ComparisonCard>
            );
          })}
        {packing.some((option) => option.difference) ? (
          <details className="rate-difference sg:m-0 sg:border-t sg:border-divider sg:[&_p]:text-[14px] sg:[&_p]:text-muted">
            <DisclosureSummary variant="muted">포장·반포장 금액 차이 보기</DisclosureSummary>
            {packing.map(
              ({ staff, label, difference }) =>
                difference && (
                  <p key={staff}>
                    <b>{label}</b>
                    <br />
                    {difference}
                  </p>
                ),
            )}
          </details>
        ) : (
          ''
        )}
        {offerUndecided ? toolBtn('applyService', '상담 때 정하기', '상담 후 결정', 'text-action', 'text') : ''}
        <details className="role-details sg:border-t sg:border-divider sg:py-2 sg:[&_h3]:mb-1 sg:[&_h3]:mt-4 sg:[&_h3]:text-[16px] sg:[&_p]:my-1 sg:[&_p]:text-[14px] sg:[&_p]:text-muted">
          <DisclosureSummary variant="muted">방식별로 내가 할 일 보기</DisclosureSummary>
          {Object.entries(roles).map(([type, [company, customer]], _index7) => (
            <Fragment key={_index7}>
              <h3>{comparisonServiceLabel(x, type)}</h3>
              <p>
                {'업체 · '}
                {company}
              </p>
              <p>
                {'고객 · '}
                {customer}
              </p>
              {type === '포장이사' ? hint(packingPriceLabel(x, estimate)) : ''}
              {homeCarry({
                size: x.size,
                type,
              })
                ? hint('추가 인력·분리·설치비 별도')
                : ''}
            </Fragment>
          ))}
        </details>
      </PanelFrame.ToolBody>
      <PanelFrame.Footer>
        {toolBtn(
          'guide',
          path ? '추천 결과' : '추천받기',
          path || 'start',
          'compare-direct sg:w-full',
          'secondary',
        )}
      </PanelFrame.Footer>
    </>
  );
}

export { invalidStoragePanel, carryComparison, comparePanel };
