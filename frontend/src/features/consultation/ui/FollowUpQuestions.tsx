import { PreparationShortcut } from './PreparationShortcut';
import { PreparationList } from './PreparationList';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import type { Preparation } from '../preparation';
import { textValue } from '../../../shared/model/text';
function followUpList(title, items) {
  if (!items.length) return '';
  return (
    <section className="follow-up sg:grid sg:min-w-0 sg:gap-1.5">
      {title && <h3 className="sg:m-0 sg:text-note sg:font-label">{textValue(title)}</h3>}
      <ul className="sg:my-0 sg:list-disc sg:pl-5 sg:text-note sg:leading-[1.55] sg:text-muted">
        {items.map((item, _index2) => (
          <li key={_index2}>{textValue(item)}</li>
        ))}
      </ul>
    </section>
  );
}
function questionSummary(preparation: Preparation, { readOnly = false } = {}) {
  const { tasks, consultation, count, remaining, next, decision } = preparation;
  if (readOnly) {
    const total = count + consultation.length;
    return total ? (
      <details className="check-later">
        <DisclosureSummary variant="muted">확인할 항목 {total}개</DisclosureSummary>
        {followUpList(
          '미리 확인하면 좋은 내용',
          tasks.map((task) => task.label),
        )}
        {followUpList('상담에서 정할 내용', consultation)}
      </details>
    ) : null;
  }
  if (!count && !consultation.length) return null;
  return (
    <div
      className="sg:group/checks sg:mb-1 sg:rounded-control sg:bg-paper sg:px-3 sg:[@media(max-height:540px)]:data-[compact=true]:has-[details:not([open])]:grid sg:[@media(max-height:540px)]:data-[compact=true]:grid-cols-[auto_minmax(0,1fr)] sg:items-center sg:gap-x-1"
      data-compact={next?.subject === 'spec' && !decision}
    >
      <details className="check-later sg:peer sg:group/check">
        <DisclosureSummary className="sg:-mx-1 sg:gap-1.5 sg:px-1 sg:text-note sg:leading-snug sg:[&>span:last-child]:ml-0">
          <span data-check-count="" className="sg:shrink-0 sg:font-action sg:[@media(max-height:540px)]:group-data-[compact=true]/checks:text-[13px]">
            {count ? (
              <>확인할 항목 <span className="sg:[@media(max-height:540px)]:group-data-[compact=true]/checks:group-not-open/check:block">{count}개</span></>
            ) : '상담에서 확인할 내용'}
          </span>
          <span className="sg:ml-auto sg:min-w-0 sg:text-end sg:font-normal sg:text-muted sg:break-keep sg:[overflow-wrap:anywhere] sg:@max-[19rem]/estimate:text-[13px]">
            {!count ? decision || consultation.length + '개' : decision
              ? '상담 · ' + decision
              : <span className="sg:group-open/check:hidden sg:[@media(max-height:540px)]:group-data-[compact=true]/checks:hidden">{remaining}</span>}
          </span>
        </DisclosureSummary>
        <div className="follow-ups sg:grid sg:gap-3 sg:pb-3">
          <PreparationList tasks={tasks} />
          {followUpList(count ? '상담에서 확인할 내용' : '', consultation)}
        </div>
      </details>
      {next && (
        // The expanded list contains the same command. Give the shortcut
        // its own return scope even in browsers that don't focus a tap.
        <div data-return-scope="check-shortcut" className="sg:min-w-0 sg:peer-open:hidden">
          <PreparationShortcut task={next} />
        </div>
      )}
    </div>
  );
}

export { followUpList, questionSummary };
