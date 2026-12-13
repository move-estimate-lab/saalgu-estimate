import { cardSurface } from '../../../shared/ui/surface-style';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import type { EstimateDocument } from '../../../entities/estimate/adapter/estimate-document';
import { useEstimateDocument } from '../hooks/useEstimateDocument';
import { EstimateRow } from './EstimateRow';
import { createContext, useContext, useId, type ReactNode } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { Preview } from '../../../entities/quote/contracts/preview';
import type { RouteMaps } from '../../address/contracts/maps';
import { reviewQuote } from './QuoteSummary';
import { ReviewRoute } from './ReviewRoute';
import { ReviewStop, ReviewStopFact, type StopField } from './ReviewStop';
import { meetingLabel, planTime, reviewTripNotes } from '../../../entities/estimate/model/summary';
import { UnitAddressField } from '../../address/ui/AddressFields';
import { field } from '../../navigation/ui/QuestionControls';
import { routePreview } from '../../address/ui/maps';
import { pictogram } from '../../shell/ui/art';
import { textValue } from '../../../shared/model/text';
import { names } from '@move-estimate-lab/quote-domain';
import { offerCargoOnReview } from '../../../entities/inventory/model/packing-check';
import { CargoRows } from '../../../entities/inventory/ui/CargoRows';
import { inventoryPreview } from '../adapter/inventory-preview';
import { LiveRegion } from '../../../shared/ui/LiveRegion';
import { preparationOverview, type Preparation } from '../../consultation/preparation';
import { questionSummary } from '../../consultation/ui/FollowUpQuestions';

type CardModel = {
  data: EstimateForm;
  document?: EstimateDocument;
  price?: Preview;
  readOnly?: boolean;
  costNotes?: boolean;
  costDetailAction?: boolean;
};
const Context = createContext<(CardModel & { document: EstimateDocument }) | null>(null);
function useCard() {
  const card = useContext(Context);
  if (!card) throw Error('EstimateCard is required');
  return card;
}
function EstimateCard({
  estimate,
  layout = 'compact',
  children,
}: {
  estimate: CardModel;
  layout?: 'compact' | 'responsive' | 'wide';
  children: ReactNode;
}) {
  const document = useEstimateDocument(estimate);
  return (
    <Context.Provider value={{ ...estimate, document }}>
      <section
        className={cardSurface + ' review-sheet estimate-card sg:group/card sg:@container/estimate sg:mx-0 sg:my-3 sg:[@media(max-height:610px)]:data-[layout=compact]:mt-1.5 sg:[@media(max-height:610px)]:data-[layout=compact]:pt-2 sg:text-ink sg:[--estimate-label:5.75rem] sg:[--key-color:var(--accent-label)] sg:[--key-offset:0px] sg:shadow-[0_1px_3px_var(--line)] sg:data-[layout=wide]:m-0 sg:data-[layout=wide]:rounded-none sg:data-[layout=wide]:bg-transparent sg:data-[layout=wide]:p-0 sg:data-[layout=wide]:shadow-none'}
        data-layout={layout}
        data-readonly={estimate.readOnly || undefined}
      >
        {children}
      </section>
    </Context.Provider>
  );
}
function Cost() {
  const { data, price, readOnly, costDetailAction } = useCard();
  return data.size ? reviewQuote(data, price, { readOnly, costDetailAction }) : null;
}
function AnswerHeading({ title, children }: { title: string; children?: ReactNode }) {
  const { readOnly } = useCard();
  const id = useId();
  return (
    <div className={children
      ? "review-answers-heading sg:flex sg:flex-wrap sg:items-center sg:justify-between sg:gap-x-2 sg:py-0.5 sg:border-t sg:border-solid sg:border-divider"
      : "review-answers-heading sg:mb-2 sg:border-t sg:border-solid sg:border-divider sg:pt-2"}>
      <h2 id={readOnly ? id : 'reviewAnswersTitle'}
        className="sg:m-0 sg:shrink-0 sg:break-keep sg:text-[1rem] sg:font-label sg:group-data-[layout=wide]/card:text-[1.4em] sg:group-data-[layout=wide]/card:font-[650]">
        {title}
      </h2>
      {children}
    </div>
  );
}
function Answers({ children, title = '신청 내용' }: { children: ReactNode; title?: string | null }) {
  return (
    <section
      className="overview review-answers sg:m-0 sg:p-0 sg:[--rail-width:20px] sg:[--estimate-label:5.75rem] sg:[--key-color:var(--accent-label)] sg:[--key-offset:0px] sg:@max-[15.5rem]/estimate:[--estimate-label:4em]"
      data-return-scope="answers"
      aria-label={title || '견적 조건'}
    >
      {title && <AnswerHeading title={title} />}
      {children}
    </section>
  );
}
function meetingEditor(data, i) {
  return (
    <details className="meeting">
      <DisclosureSummary variant="muted" data-meeting={i}>
        {textValue(meetingLabel(data, i))}
      </DisclosureSummary>
      <div data-input-context="" className="sg:grid sg:gap-4 sg:pt-1 sg:pb-3">
        {field(data, 'handoff' + i, names[i] + '에서 만날 곳', '예) 지상 주차장 입구')}
        <UnitAddressField
          data={data}
          i={i}
          attributes={{
            'data-field': 'detail' + i,
            'data-unit-address': '',
          }}
        />
      </div>
    </details>
  );
}

function Route({ children }: { children?: ReactNode }) {
  const {
    data,
    readOnly,
    document: { route },
  } = useCard();
  return (
    <ReviewRoute>
      {route.stops.map((stop) => (
        <ReviewStop key={stop.index} stop={stop} readOnly={readOnly}>
          {stop.meeting && !readOnly && meetingEditor(data, stop.index)}
        </ReviewStop>
      ))}
      {route.shared && <ReviewStopFact fact={route.shared} />} {children}
    </ReviewRoute>
  );
}
function RouteStop({
  index,
  onEdit,
}: {
  index: 0 | 1;
  onEdit?: (field: StopField) => void;
}) {
  const {
    readOnly,
    document: { route },
  } = useCard();
  return (
    <ReviewStop
      stop={route.stops[index]}
      readOnly={readOnly}
      onEdit={onEdit}
    />
  );
}
function SharedHelp() {
  const { shared } = useCard().document.route;
  return shared ? <ReviewStopFact fact={shared} /> : null;
}
function MapRoute({ maps }: { maps: RouteMaps }) {
  return routePreview(useCard().data, maps);
}
function Row({
  action,
  tool,
  icon,
  label,
  children,
}: {
  action?: string;
  tool?: string;
  icon?: string;
  label: string;
  children: ReactNode;
}) {
  const { readOnly } = useCard();
  return (
    <EstimateRow
      label={
        <>
          {icon && pictogram(icon)}
          {label}
        </>
      }
      action={readOnly ? undefined : action}
      tool={readOnly ? undefined : tool}
    >
      {children}
    </EstimateRow>
  );
}
function Size() {
  const { data } = useCard();
  return (
    <Row action="edit0" label="집 크기">
      {data.size || '미입력'}
    </Row>
  );
}
function Plan() {
  const { data, document } = useCard();
  const [plan, ...extra] = document.plan;
  return (
    <Row action="editService" icon={data.type || '상담 후 결정'} label="이사 방식">
      {plan || '미입력'}
      {extra.map((line, i) => (
        <span
          key={i}
          className="plan-notes sg:mt-0.5 sg:block sg:text-[.9em] sg:font-action sg:text-muted"
        >
          {line}
        </span>
      ))}
    </Row>
  );
}
function DateRow() {
  const { data, readOnly, document } = useCard();
  return (
    <Row action="revisedate" icon="date" label={document.storage.storage ? '맡기는 날' : '이사 일정'}>
      {!readOnly && !data.date && !data.period
        ? <span className="sg:text-accent sg:font-action">날짜 선택<span className="sg:sr-only"> · {planTime(data)}</span></span>
        : planTime(data)}
      <span className="plan-notes sg:block sg:text-[.9em] sg:whitespace-pre-line sg:text-muted" id={readOnly ? undefined : 'reviewPickup'}>
        {[document.storage.departure, reviewTripNotes(data, { editable: !readOnly })].filter(Boolean).join('\n')}
      </span>
    </Row>
  );
}
function Storage() {
  const { storage, storageValue, pickup, arrival } = useCard().document.storage;
  return (
    <Row action="storagePlan" icon="보관이사" label={storage ? '받는 날' : '짐 보관'}>
      {storage ? pickup : storageValue}
      {arrival && <span className="plan-notes sg:mt-0.5 sg:block sg:text-[.9em] sg:font-action sg:text-muted">{arrival}</span>}
      {storage && (
        <span className="plan-notes sg:mt-0.5 sg:block sg:text-[.9em] sg:font-action sg:text-muted">
          {storageValue}
        </span>
      )}
    </Row>
  );
}
function Inventory({ children }: { children?: ReactNode }) {
  const { data, readOnly, document } = useCard();
  if (children) return <>{children}</>;
  const { single, total, items, remaining, remainingCount, packing, memo } = inventoryPreview(document);
  const packingNotes = packing.length > 0 && (
    <span className="sg:grid sg:gap-1 sg:text-note sg:text-muted sg:font-normal sg:break-keep sg:[overflow-wrap:anywhere]">
      {packing.map(line => <span key={line}>{line}</span>)}
    </span>
  );
  if (single) {
    const entry = (
      <Row tool="inventory" icon="cargo" label="짐 목록">
        <CargoRows items={items} />
      </Row>
    );
    if (!packingNotes) return entry;
    // Keep the edit button anchored to the item. Its touch area also
    // covers the packing notes, even when they wrap on a short screen.
    return (
      <section
        data-review-inventory=""
        className="sg:relative sg:mb-1 sg:min-w-0 sg:border-b sg:border-divider sg:pb-2 sg:[&>button]:before:absolute sg:[&>button]:before:inset-0 sg:[&>button>span]:relative"
      >
        {entry}
        <span className="sg:block sg:ps-5">{packingNotes}</span>
      </section>
    );
  }
  if (!items.length && !packing.length && !memo) {
    return (
      <Row tool="inventory" icon="cargo" label={!readOnly && offerCargoOnReview(data) ? '큰 짐 있나요?' : '짐 목록'}>
        {readOnly ? document.emptyCargo : <span className="sg:text-accent sg:font-action">짐 추가</span>}
      </Row>
    );
  }
  return (
    <section className="sg:mb-1 sg:min-w-0 sg:border-b sg:border-divider sg:pb-1" data-review-inventory="">
      <EstimateRow tool={readOnly ? undefined : 'inventory'} layout="list" label={<>{pictogram('cargo')}짐 목록</>}>
        <span className="sg:text-end sg:font-action sg:leading-6 sg:tabular-nums">
          {total ? '총 ' + total + '개' : !readOnly && !packing.length && <span className="sg:text-accent">짐 추가</span>}
        </span>
        <span className="sg:col-span-full sg:row-start-2 sg:grid sg:min-w-0 sg:gap-2.5 sg:empty:hidden">
          {items.length > 0 && <CargoRows items={items} />}
          {packingNotes}
        </span>
      </EstimateRow>
      {remaining.length > 0 && (
        <details className="sg:ps-5 sg:pb-2 sg:text-note">
          <DisclosureSummary variant="muted">나머지 짐 {remainingCount}개</DisclosureSummary>
          <CargoRows items={remaining} />
        </details>
      )}
      {memo && (
        <EstimateRow layout="list" label="짐 메모" action={readOnly ? undefined : 'editCargoNote'}>
          <span
            className={
              'plan-notes sg:col-span-full sg:row-start-2 sg:whitespace-pre-line sg:break-keep sg:wrap-anywhere sg:text-note sg:font-normal sg:text-muted' +
              (readOnly ? '' : ' sg:line-clamp-3')
            }
          >
            {memo}
          </span>
        </EstimateRow>
      )}
    </section>
  );
}
function Questions({ preparation }: { preparation?: Preparation }) {
  const { data, readOnly } = useCard();
  return (
    <LiveRegion>
      <div id={readOnly ? undefined : 'reviewQuestions'} aria-live="polite">
        {questionSummary(preparation ?? preparationOverview(data), { readOnly })}
      </div>
    </LiveRegion>
  );
}
function DocumentFacts() {
  const { facts } = useCard().document;
  return (
    <dl className="estimate-document-facts sg:m-0 sg:mb-3 sg:last:mb-0 sg:last:mt-2 sg:last:border-t sg:last:border-b-0 sg:last:pb-0 sg:flex sg:flex-wrap sg:items-baseline sg:gap-x-6 sg:gap-y-1 sg:border-b sg:border-solid sg:border-divider sg:py-2.5 sg:text-[14px] sg:leading-[1.5]">
      {facts.map(({ label, value }) => (
        <div key={label} className="sg:flex sg:items-baseline sg:gap-2">
          <dt className="sg:text-muted">{label}</dt>
          <dd className="sg:m-0 sg:font-label sg:tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
EstimateCard.DocumentFacts = DocumentFacts;
EstimateCard.Cost = Cost;
EstimateCard.Answers = Answers;
EstimateCard.AnswerHeading = AnswerHeading;
EstimateCard.Route = Route;
EstimateCard.RouteStop = RouteStop;
EstimateCard.SharedHelp = SharedHelp;
EstimateCard.Map = MapRoute;
EstimateCard.Size = Size;
EstimateCard.Plan = Plan;
EstimateCard.Date = DateRow;
EstimateCard.Storage = Storage;
EstimateCard.Inventory = Inventory;
EstimateCard.Questions = Questions;
export { EstimateCard };
