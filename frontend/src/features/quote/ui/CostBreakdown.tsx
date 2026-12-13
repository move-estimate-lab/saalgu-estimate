import { optionExclusions } from '../../../entities/quote/model/pending-cost';
import { rateDescription } from '../services/comparison';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { applicableCostRules, missingCostLabels } from '../services/cost-disclosures';
import { hint } from '../../../shared/ui/actions';
import { band, isKnownService } from '@move-estimate-lab/quote-domain';
import { movingIllustration } from '../../shell/ui/art';
import { textValue } from '../../../shared/model/text';
import { chargeRows } from './ChargeRows';
import { Fragment } from 'react';
function optionPrices(q) {
  if (!q.options?.length) return hint('이전에 저장한 견적에는 방식별 금액이 없어요.');
  const rows = q.options
    .filter((option) => isKnownService(option.type))
    .map((option, _index) => (
      <li key={_index}>
        {movingIllustration(option.type)}
        <div>
          <div className="shared-rate sg:flex sg:flex-wrap sg:items-baseline sg:justify-between sg:gap-2 sg:[&_strong]:tabular-nums">
            <b>{textValue(option.label || option.type)}</b>
            <strong>{textValue(band(option))}</strong>
          </div>
          <small>
            {textValue(rateDescription(option))}
            {optionExclusions(option) && ' ' + optionExclusions(option)}
          </small>
        </div>
      </li>
    ));
  return (
    <>
      <ul className="shared-rates sg:my-2 sg:grid sg:list-none sg:gap-2 sg:p-0 sg:[&>li]:grid sg:[&>li]:grid-cols-[44px_minmax(0,1fr)] sg:[&>li]:items-start sg:[&>li]:gap-3 sg:[&_svg]:size-touch sg:[&_small]:text-muted">
        {rows}
      </ul>
      {q.distanceBasis ? hint(q.distanceBasis) : ''}
    </>
  );
}
function quoteDetails(q, showTotal = true, data = undefined) {
  if (q.rangeOnly)
    return (
      <section className="price-card sg:my-2 sg:rounded-control sg:bg-paper sg:p-3 sg:text-ink sg:[&_h2]:m-0 sg:[&_h2]:text-[18px]">
        <h2>방식별 예상 비용</h2>
        {optionPrices(q)}
      </section>
    );
  return (
    <section className="price-card sg:my-2 sg:rounded-control sg:bg-paper sg:p-3 sg:text-ink sg:[&_h2]:m-0 sg:[&_h2]:text-[18px]">
      {showTotal ? (
        <>
          <h2>
            {q.fixedAmount ? '고정 견적 ' : q.pendingCosts?.length ? '예상 소계 ' : '예상 비용 '}
            {band(q)}
          </h2>
        </>
      ) : (
        ''
      )}
      {chargeRows(q.lines, data)}
      {q.missing.length ? (
        <div className="unpriced sg:mt-3 sg:rounded-control sg:bg-peach sg:p-3 sg:text-note sg:leading-[1.55]">
          <b>미확정 비용</b>
          {missingCostList(q)}
        </div>
      ) : (
        ''
      )}
      {calculationRules(data)}
    </section>
  );
}
function missingCostList(q) {
  return (
    <ul className="sg:my-2 sg:list-disc sg:ps-5 sg:text-note sg:leading-[1.55] sg:text-muted">
      {missingCostLabels(q).map((value, index) => (
        <li key={index}>{textValue(value)}</li>
      ))}
    </ul>
  );
}
function calculationRules(data) {
  return (
    <details className="calculation-rules sg:my-1 sg:border-0 sg:p-0 sg:[&>summary]:min-h-touch sg:[&>summary]:py-2.5 sg:[&>summary]:font-label sg:[&>summary]:text-muted">
      <DisclosureSummary variant="muted">어떻게 계산했나요?</DisclosureSummary>
      <p>비용 비교를 위한 자체 계산이며 살구의 공식 요금과 다를 수 있어요.</p>
      <dl className="cost-rules sg:my-2 sg:grid sg:grid-cols-[auto_minmax(0,1fr)] sg:gap-x-3 sg:gap-y-2 sg:text-[14px] sg:leading-[1.5] sg:[&_dt]:text-muted sg:[&_dd]:m-0">
        {applicableCostRules(data).map(([key, value]) => (
          <Fragment key={key}>
            <dt>{key}</dt>
            <dd>{value}</dd>
          </Fragment>
        ))}
      </dl>
    </details>
  );
}
export { optionPrices, quoteDetails, missingCostList, calculationRules };
