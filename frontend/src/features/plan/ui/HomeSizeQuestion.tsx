import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { readHomeEstimate } from '../home-entry';
import { textValue } from '../../../shared/model/text';
import { Button } from '../../../shared/ui/Button';
import { HomeSizeChoices } from './HomeSizeChoices';

function HomeSizeQuestion({
  estimate,
  entry,
  children,
}: {
  estimate: EstimateForm & { previousSize?: string };
  entry: ReturnType<typeof readHomeEstimate>;
  children?: React.ReactNode;
}) {
  const hint = entry?.area ? '예상 평수 · ' + entry.area : '';
  return (
    <>
      {estimate.previousSize ? (
        <p className="notice sg:mb-4 sg:rounded-control sg:bg-peach sg:p-3">
          이전 선택 · {textValue(estimate.previousSize)}
        </p>
      ) : (
        ''
      )}
      {entry?.type ? (
        <div className="home-selection sg:flex sg:flex-wrap sg:items-center sg:gap-x-2 sg:gap-y-1">
          <span className="sg:text-note sg:text-muted">홈에서 고른 방식</span>
          <b>{textValue(entry.type)}</b>
          <Button type="button" variant="link" className="sg:ml-auto" data-act="changeHomeService">
            다시 선택
          </Button>
        </div>
      ) : (
        ''
      )}
      {entry && (
        <p className="sg:my-2 sg:empty:hidden sg:text-note sg:text-muted">{hint}</p>
      )}
      <HomeSizeChoices estimate={estimate} />
      {children}
    </>
  );
}

export { HomeSizeQuestion };
