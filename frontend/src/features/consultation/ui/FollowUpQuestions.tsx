import { PreparationList } from './PreparationList';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { preparationOverview } from '../preparation';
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
function questionSummary(data, { readOnly = false } = {}) {
  const { tasks, consultation, count, preview, first } = preparationOverview(data);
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
    <details className="check-later sg:mb-1 sg:rounded-control sg:bg-paper sg:px-3">
      <DisclosureSummary className="sg:-mx-2 sg:px-2 sg:gap-2 sg:text-note sg:leading-snug sg:[&>span:last-child]:ml-0">
        <span className="sg:shrink-0 sg:font-action">
          {count ? '확인할 항목 ' + count + '개' : '상담에서 확인할 내용'}
        </span>
        <span className="sg:ml-auto sg:min-w-0 sg:truncate sg:font-normal sg:text-muted sg:[details[open]>summary>&>*]:hidden">
          {count ? (
            <>
              <span className="sg:@max-[19rem]/estimate:hidden">{preview}</span>
              <span className="sg:@min-[19rem]/estimate:hidden">{first}</span>
            </>
          ) : (
            consultation.length + '개'
          )}
        </span>
      </DisclosureSummary>
      <div className="follow-ups sg:grid sg:gap-3 sg:pb-3">
        <PreparationList tasks={tasks} />
        {followUpList(count ? '상담에서 확인할 내용' : '', consultation)}
      </div>
    </details>
  );
}

export { followUpList, questionSummary };
