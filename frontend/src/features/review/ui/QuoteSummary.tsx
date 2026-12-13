import { PreviewRecovery, type PreviewState } from '../../quote/ui/preview-status';
import { QuoteSpinner } from '../../quote/ui/QuoteSpinner';
import { UpdatedValue } from '../../../shared/ui/UpdatedValue';
import { ComparisonCard } from '../../quote/ui/ComparisonCard';
import { comparisonTerms, reviewCharges } from '../services/assumptions';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import { distanceCaption, estimateHeading, priceCaveat } from '../../../entities/quote/model/price-labels';
import { toolBtn } from '../../../shared/ui/actions';
import { band, storageIncludesPacking } from '@move-estimate-lab/quote-domain';
import { textValue } from '../../../shared/model/text';
import { pictogram } from '../../shell/ui/art';
import { estimate } from '../../../entities/quote/preview';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
function reviewRates(d, q, readOnly, recovery, pending: boolean) {
  return (
    <>
      <div
        id={readOnly ? undefined : 'reviewPrice'}
        className="review-total sg:flex sg:flex-wrap sg:items-center sg:justify-between sg:gap-2 sg:[&_h1]:m-0 sg:[&_h1]:text-base"
      >
        <h1 className="sg:inline-flex sg:items-center sg:gap-1">
          {estimateHeading(d, true)}
          {!readOnly && <QuoteSpinner pending={pending} />}
        </h1>
        <div className="sg:flex sg:items-center sg:gap-1 sg:empty:hidden">
          {recovery}
          {!readOnly && toolBtn('quote', recovery ? '상세 ›' : '상세·비교 ›', '', 'save-review', 'link')}
        </div>
      </div>
      <div className="review-rates sg:my-2 sg:[@media(max-height:610px)]:my-0 sg:[@media(max-height:610px)]:[&>.rate-choice]:py-0.5 sg:grid sg:divide-y sg:divide-divider">
        {q.options.map((option) => (
          <ComparisonCard.Rate
            className="rate-choice"
            key={option.type + (option.help || '')}
            fixed={readOnly}
            data-tool="applyService"
            data-value={option.type}
            data-help={option.help}
            data-staff={option.staff}
          >
            {pictogram(option.type)}
            <span className="sg:break-keep">{textValue(option.label)}</span>
            <strong>
              {recovery ? band(option) : <UpdatedValue>{band(option)}</UpdatedValue>}
            </strong>
            {!readOnly && <ComparisonCard.Action>선택</ComparisonCard.Action>}
            {option.staff === '필요해요' && <small>주방 짐·옷 포장 포함</small>}
            {option.help === '없음' && <small>추가 인력 1명 포함</small>}
            {hasStorage(option) && (
              <small>
                {option.storageExtra ? '보관료 별도' : '보관료 포함'} ·{' '}
                {storageIncludesPacking(d.serviceDrafts || {}) ? '포장비 포함' : '포장비 별도'}
              </small>
            )}
          </ComparisonCard.Rate>
        ))}
      </div>
    </>
  );
}
function reviewAssumptions(data, q) {
  if (q.rangeOnly) {
    const terms = comparisonTerms(data, q);
    return (
      <span className="sg:grid sg:grid-cols-[auto_minmax(0,1fr)] sg:gap-x-2 sg:gap-y-0.5 sg:rounded-[10px] sg:bg-peach sg:px-3 sg:py-2 sg:[@media(max-height:610px)]:py-1 sg:text-ink">
        <b className="sg:font-label">기준</b>
        <span className="distance-row">{terms.basis}</span>
        {terms.excluded && (
          <>
            <b className="sg:font-label">미포함</b>
            <span>{terms.excluded}</span>
          </>
        )}
      </span>
    );
  }
  const { notes, extra, included } = reviewCharges(data, q);
  const excluded = extra.length ? (
    <strong className="excluded-cost sg:mb-1.5 sg:[@media(max-height:610px)]:mb-1 sg:[@media(max-height:610px)]:py-1 sg:block sg:rounded-[10px] sg:bg-peach sg:px-3 sg:py-2 sg:text-ink sg:font-action sg:[&_b]:font-label sg:[&_span>span]:inline-block">
      <b>미포함</b>
      {' · '}
      <span>
        {extra.map((item, i) => (
          <span key={i}>
            {textValue(item)}
            {i < extra.length - 1 ? ',\u00a0' : ''}
          </span>
        ))}
      </span>
    </strong>
  ) : (
    ''
  );
  const inclusion = included.length ? (
    <span className="included-charges sg:mb-1.5 sg:[@media(max-height:610px)]:mb-1 sg:flex sg:items-baseline sg:gap-2 sg:text-ink sg:[&_b]:shrink-0 sg:[&_b]:font-label">
      <b>포함</b>
      <span>
        {included.map((item, i) => (
          <span className="sg:inline-block sg:break-keep" key={i}>
            {textValue(item)}
            {i < included.length - 1 ? ',\u00a0' : ''}
          </span>
        ))}
      </span>
    </span>
  ) : (
    ''
  );
  const context = notes.length
    ? notes.map(textValue).join(' · ')
    : excluded || inclusion
      ? ''
      : textValue(priceCaveat(q));
  return (
    <>
      {inclusion}
      {excluded}
      {context}
    </>
  );
}
type QuoteDisplay = { readOnly?: boolean; costDetailAction?: boolean; status?: PreviewState };

function reviewQuote(d, q = estimate(d), { readOnly, costDetailAction, status }: QuoteDisplay = {}) {
  const recovery =
    !readOnly && (status === 'failed' || status === 'offline') ? (
      <PreviewRecovery layout="summary" status={status} />
    ) : null;
  const heading = q.rangeOnly ? (
    reviewRates(d, q, readOnly, recovery, status === 'pending')
  ) : (
    <div className="review-total amount sg:block">
      <div className="review-basis sg:flex sg:flex-wrap sg:items-baseline sg:gap-x-2 sg:text-muted sg:text-[14px] sg:[&_h1]:m-0 sg:[&_h1]:text-[14px] sg:[&_h1]:font-label">
        <h1>{q.fixedAmount ? '고정 견적' : textValue(estimateHeading(d))}</h1>
        <span className="distance-row sg:my-0 sg:text-[14px] sg:leading-[1.45] sg:text-muted">
          {textValue(distanceCaption(d))}
        </span>
      </div>
      {readOnly && !costDetailAction ? (
        <div className="review-breakdown sg:flex sg:min-h-touch sg:w-full sg:items-center sg:justify-between sg:gap-2 sg:p-0">
          <strong className="quote-amount export-amount sg:text-[1.85em] sg:font-[var(--weight-price)] sg:tabular-nums sg:tracking-[-.025em] sg:leading-[1.25]">
            {band(q)}
          </strong>
        </div>
      ) : (
        <div className="sg:flex sg:items-center sg:gap-1">
          {toolBtn(
            'quote',
            <>
              <strong
                className="quote-amount sg:text-[clamp(19px,8.65cqi,31px)] sg:font-[var(--weight-price)] sg:tabular-nums sg:tracking-[-.025em] sg:leading-[1.25] sg:break-keep"
                id="reviewPrice"
                aria-live="polite"
                aria-atomic="true"
              >
                {recovery ? band(q) : <UpdatedValue>{band(q)}</UpdatedValue>}
                {status === 'pending' && <QuoteSpinner pending />}
              </strong>
              <span className="sg:shrink-0 sg:rounded-control sg:bg-peach sg:px-2.5 sg:py-2 sg:text-[14px] sg:max-[360px]:px-1.5 sg:font-label sg:text-accent">
                {readOnly ? '비용 상세 ›' : recovery ? '상세 ›' : '상세·비교 ›'}
              </span>
            </>,
            '',
            'review-breakdown sg:flex sg:min-h-touch sg:items-center sg:justify-between sg:gap-2 sg:px-0 sg:text-start',
            'row',
          )}
          {recovery}
        </div>
      )}
    </div>
  );
  return (
    <LiveRegion>
      <section className="review-pricing" data-return-scope="pricing" aria-busy={status === 'pending' || undefined}>
        {heading}
        <p
          className="price-caveat sg:mt-2 sg:mb-3 sg:[@media(max-height:610px)]:my-1 sg:empty:hidden sg:break-keep sg:text-[14px] sg:leading-[1.45] sg:text-muted"
          id={readOnly ? undefined : 'priceCaveat'}
        >
          {reviewAssumptions(d, q)}
        </p>
      </section>
    </LiveRegion>
  );
}
export { reviewQuote };
