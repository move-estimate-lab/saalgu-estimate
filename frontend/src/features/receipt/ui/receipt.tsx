import { cardSurface } from '../../../shared/ui/surface-style';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { EstimateCard } from '../../review/ui/EstimateCard';
import { receiptDetailRows } from '../adapter/details';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import { Fragment } from 'react';
import { textValue } from '../../../shared/model/text';
import { lines } from '../../../shared/ui/lines';
import { unknown } from '@move-estimate-lab/quote-domain';
import { optionPrices, quoteDetails } from '../../quote/ui/CostBreakdown';
import { hint } from '../../../shared/ui/actions';
import { priceScope } from '../../../entities/quote/model/price-basis';
import { ReceiptContact } from './ReceiptContact';
import { receiptMemo } from '../services/summary';
import { btn } from '../../shell/ui/base';

function receiptDetails(data) {
  const rows = receiptDetailRows(data);
  return (
    <LiveRegion>
      <dl className="sg:m-0 sg:grid sg:grid-cols-[4em_minmax(0,1fr)] sg:gap-x-3 sg:gap-y-3 sg:pb-4 sg:pt-1.5 sg:leading-normal">
        {rows.map(({ label, values }, _index2) => (
          <Fragment key={_index2}>
            <dt className="sg:break-keep sg:text-muted">{textValue(label)}</dt>
            <dd className="sg:m-0 sg:break-keep sg:whitespace-pre-line sg:[overflow-wrap:anywhere]">
              {lines(values)}
            </dd>
          </Fragment>
        ))}
      </dl>
    </LiveRegion>
  );
}

function receiptCost(data) {
  const q = data.quote;
  if (q.rangeOnly)
    return (
      <details className="receipt-cost sg:m-0 sg:border-0 sg:border-t sg:border-solid sg:border-divider sg:py-1">
        <DisclosureSummary>방식별 예상 비용 보기</DisclosureSummary>
        {optionPrices(q)}
      </details>
    );
  return (
    <>
      <details className="receipt-cost sg:m-0 sg:border-0 sg:border-t sg:border-solid sg:border-divider sg:py-1">
        <DisclosureSummary>
          <span>비용 내역</span>
        </DisclosureSummary>
        {quoteDetails(q, false, data)}
      </details>
      {q.pendingCosts?.length ? hint(priceScope(q)) : ''}
    </>
  );
}

function receiptView(d, owner, onSaved) {
  const memo = receiptMemo(d);
  const title = d.bookingAmount ? d.bookingAmount + '만 원으로 예약이 접수됐어요' : d.call ? '전화 상담 요청을 저장했어요' : '견적 신청서를 저장했어요';
  return (
    <>
      <section className="receipt-status sg:px-0 sg:pt-5 sg:pb-[22px] sg:text-center">
        <svg
          className="sg:mx-auto sg:block sg:size-12 sg:text-[var(--primary)]"
          aria-hidden="true"
          viewBox="0 0 56 56"
        >
          <circle cx="28" cy="28" r="28" fill="currentColor" />
          <path
            d="m16 28 8 8 16-17"
            fill="none"
            stroke="white"
            strokeWidth="4.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <h1
          className="sg:mb-1.5 sg:mt-3.5 sg:text-[length:var(--question-size)] sg:font-[var(--weight-question)] sg:leading-[1.35]"
          tabIndex={-1}
        >
          {title}
        </h1>
      </section>
      <section
        className={
          cardSurface +
          ' receipt-sheet sg:[&:has(>.receipt-info[open])>.estimate-card]:hidden sg:[&:has(>.receipt-info[open])>.saved-note]:hidden'
        }
        aria-label="저장한 신청 내역"
      >
        <ReceiptContact contact={d} owner={owner} onSaved={onSaved} />
        {d.size === unknown && d.inventory?.length ? <p>등록한 짐만 기준으로 계산했어요.</p> : ''}
        <details
          className="receipt-info sg:m-0 sg:border-0 sg:border-t sg:border-solid sg:border-divider sg:py-1"
          data-replaces-summary=""
        >
          <DisclosureSummary>
            신청 내용
            <span className="show-info sg:ml-auto sg:text-[14px] sg:text-muted sg:[details[open]>summary>&]:hidden">
              상세 보기
            </span>
            <span className="hide-info sg:ml-auto sg:text-[14px] sg:text-muted sg:[details:not([open])>summary>&]:hidden">
              요약 보기
            </span>
          </DisclosureSummary>
          {receiptDetails(d)}
        </details>
        {memo ? (
          <div className="saved-note sg:my-3 sg:rounded-control sg:bg-paper sg:p-3">
            <b>상담 요청에 담긴 메모</b>
            <p>{textValue(memo)}</p>
          </div>
        ) : (
          ''
        )}
        <EstimateCard estimate={{ data: d, price: d.quote, readOnly: true }}>
          <EstimateCard.Cost />
          <EstimateCard.Answers>
            <EstimateCard.DocumentFacts />
            <EstimateCard.Route />
            <EstimateCard.Plan />
            <EstimateCard.Date />
            <EstimateCard.Storage />
            <EstimateCard.Inventory />
            <EstimateCard.Questions />
          </EstimateCard.Answers>
        </EstimateCard>
        {receiptCost(d)}
      </section>
      <p className="receipt-id sg:my-3 sg:text-center sg:text-[13px] sg:leading-[1.55] sg:text-muted">
        {'접수 번호 '}
        <span className="sg:select-all sg:tabular-nums">{textValue(d.receipt)}</span>
        <br />
        직원용 상담함에 30일간 보관해요.
        <br />이 화면은 새로고침하면 다시 열 수 없어요.
      </p>
      {btn('reset', '새 견적 알아보기', 'restart-quote sg:w-full', 'secondary')}
    </>
  );
}

export { receiptView, receiptDetails };
