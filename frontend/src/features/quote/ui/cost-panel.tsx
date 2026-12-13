import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { costPanelSummary, pendingCostLines } from '../services/cost-summary';
import { chargeRows } from './ChargeRows';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { toolBtn } from '../../../shared/ui/actions';
import { textValue } from '../../../shared/model/text';
import { band } from '@move-estimate-lab/quote-domain';
import { lines } from '../../../shared/ui/lines';
import { calculationRules, missingCostList, quoteDetails } from './CostBreakdown';
import { estimate } from '../../../entities/quote/preview';
import { illustrations, movingIllustration } from '../../shell/ui/art';
import { roadComparison } from '../../distance/ui/DistancePanel';
// Local line icons keep controls distinct from the moving illustrations.
function costAction(action, icon, label) {
  return toolBtn(
    action,
    <>
      <ActionIcon name={icon} />
      <span>{label}</span>
    </>,
    '',
    'cost-action sg:flex sg:min-h-[64px] sg:flex-col sg:items-center sg:justify-center sg:gap-1.5 sg:px-1 sg:py-2.5 sg:text-[14px] sg:font-label sg:[&_svg]:size-[22px] sg:[&_svg]:text-accent',
    'row',
  );
}
function costEdit(action, icon, label, value) {
  return toolBtn(
    action,
    <>
      <ActionIcon name={icon} />
      <span>{label}</span>
      <small>{textValue(value)}</small>
      <ActionIcon name="next" />
    </>,
    '',
    'cost-edit sg:grid sg:min-h-[54px] sg:grid-cols-[22px_auto_minmax(0,1fr)_16px] sg:items-center sg:gap-2 sg:border-b sg:border-divider sg:px-0 sg:py-3 sg:text-start sg:font-label sg:[&_small]:text-end sg:[&_small]:text-muted sg:[&_svg]:size-[22px] sg:[&_svg:last-child]:size-4',
    'row',
  );
}
function costLedger(data, q, facts) {
  const paid = q.lines.filter((line) => line.high);
  const included = q.lines.filter((line) => !line.high);
  const extra = q.missing.length ? (
    <details className="cost-pending sg:mb-1 sg:mt-4 sg:rounded-control sg:bg-paper sg:px-3.5 sg:[&_small]:mt-1 sg:[&_small]:block sg:[&_small]:text-[14px] sg:[&_small]:text-muted">
      <DisclosureSummary variant="muted">
        <span>
          추가로 확인할 비용<small>{lines(pendingCostLines(data, q))}</small>
        </span>
      </DisclosureSummary>
      {missingCostList(q)}
    </details>
  ) : (
    ''
  );
  return (
    <section className="price-card cost-ledger sg:m-0 sg:bg-transparent sg:p-0 sg:[&_summary]:flex sg:[&_summary]:min-h-touch sg:[&_summary]:items-center sg:[&_summary]:justify-between sg:[&_summary]:gap-2 sg:[&_summary]:py-2 sg:[&_summary]:font-label">
      <h3>금액에 반영된 항목</h3>
      {chargeRows(paid, data)}
      {facts ? (
        <p className="cost-scope sg:my-2 sg:text-[14px] sg:leading-[1.45] sg:text-muted">
          {textValue(facts)}
        </p>
      ) : (
        ''
      )}
      {included.length ? (
        <details>
          <DisclosureSummary variant="muted">
            {'추가금 없는 항목 '}
            {included.length}개
          </DisclosureSummary>
          {chargeRows(included)}
        </details>
      ) : (
        ''
      )}
      {extra}
      {calculationRules(data)}
    </section>
  );
}
function costPanel(data, q, saved, personalLibrary = true, readOnly = false) {
  const summary = costPanelSummary(data, q, estimate);
  const illustration = illustrations[data.type]
    ? movingIllustration(data.type)
    : movingIllustration('origin');
  const actions = (
    <div className="cost-actions sg:mb-6 sg:mt-4 sg:grid sg:grid-cols-3 sg:rounded-[16px] sg:bg-peach">
      {costAction('compare', 'compare', '방식 비교')}
      {personalLibrary &&
        (saved
          ? costAction('savedLibrary', 'check', '저장함')
          : costAction('savePlan', 'save', '견적 저장'))}
      {personalLibrary && costAction('exportQuote', 'share', '공유하기')}
    </div>
  );
  const hero = (
    <div className="cost-hero sg:flex sg:items-center sg:justify-between sg:gap-2 sg:[&_span]:text-muted sg:[&_span]:text-note sg:[&_h2]:mb-0 sg:[&_h2]:mt-1 sg:[&_h2]:text-[clamp(27px,8vw,33px)] sg:[&_h2]:font-[var(--weight-price)] sg:[&_h2]:leading-[1.25] sg:[&_svg]:h-[54px] sg:[&_svg]:w-[68px] sg:[&_img]:h-[54px] sg:[&_img]:w-[68px] sg:[&_img]:object-contain">
      <div>
        <span>{textValue(summary.title)}</span>
        <h2>{q.rangeOnly ? '방식별 예상 비용' : band(q)}</h2>
      </div>
      {illustration}
    </div>
  );
  const changes = (
    <>
      {costEdit('inventory', 'box', '짐 목록·사진', summary.inventory)}
      {costEdit('calendar', 'date', '날짜별 비용', data.date || data.period || '날짜 미정')}
      {data.a0 && data.a1 && costEdit('distance', 'route', '이동 거리', summary.distance)}
    </>
  );
  return (
    <div className="cost-panel sg:min-w-0 sg:text-ink sg:break-keep sg:[overflow-wrap:anywhere] sg:[&_h3]:mb-2 sg:[&_h3]:mt-0 sg:[&_h3]:text-[18px] sg:[&_h3]:font-label sg:[&_h3]:leading-[1.45]">
      {hero}
      <p className="cost-basis sg:mb-0 sg:mt-2 sg:text-[14px] sg:leading-[1.55] sg:text-pretty sg:text-muted">
        {textValue(summary.basis)}
        {summary.surcharges ? (
          <>
            <br />
            {textValue(summary.surcharges)}
          </>
        ) : (
          ''
        )}
      </p>
      {!readOnly && actions}
      {!readOnly && summary.unknownLoad
        ? toolBtn('inventory', '짐으로 금액 좁히기 ›', '', 'text-action', 'text')
        : ''}
      {q.rangeOnly ? quoteDetails(q) : costLedger(data, q, summary.facts)}
      {!readOnly && (
        <section className="cost-edits sg:my-3 sg:border-t sg:border-solid sg:border-divider sg:pt-4">
          <h3>조건 바꿔보기</h3>
          {changes}
        </section>
      )}
      {!readOnly && roadComparison(data)}
    </div>
  );
}
export { costPanel };
