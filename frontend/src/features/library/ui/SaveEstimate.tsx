import type { EstimateForm } from '../../../entities/estimate/model/form';
import { Button } from '../../../shared/ui/Button';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { useSaveEstimate } from '../hooks/useSaveEstimate';

export function SaveEstimate({ estimate }: { estimate: EstimateForm }) {
  const { saved, error, save } = useSaveEstimate(estimate);
  return (
    <>
      <div className="sg:ml-auto sg:flex sg:flex-wrap sg:items-center sg:gap-x-2 sg:@max-[18rem]/estimate:gap-x-1 sg:text-note sg:[&_svg]:size-4">
        <Button
          variant="link"
          type="button"
          title={saved ? '이 기기에 저장한 견적 보기' : '이 기기에 저장'}
          data-tool={saved ? 'savedLibrary' : undefined}
          onClick={saved ? undefined : save}
          aria-haspopup={saved ? 'dialog' : undefined}
          className="sg:inline-flex sg:items-center sg:gap-1 sg:px-1! sg:@max-[18rem]/estimate:px-0.5! sg:whitespace-nowrap"
        >
          <span className={saved ? 'sg:inline-flex' : 'sg:inline-flex sg:@max-[18rem]/estimate:hidden'}>
            <ActionIcon name={saved ? 'check' : 'save'} />
          </span>
          <span aria-live="polite">{saved ? '저장함' : '이 기기에 저장'}</span>
        </Button>
        <span aria-hidden="true" className="sg:h-3 sg:w-px sg:bg-divider" />
        <Button
          type="button"
          variant="text"
          aria-haspopup="dialog"
          data-act="newEstimate"
          className="sg:inline-flex sg:items-center sg:gap-1 sg:px-1! sg:@max-[18rem]/estimate:px-0.5! sg:whitespace-nowrap"
        >
          <ActionIcon name="add" />새 견적
        </Button>
      </div>
      {error && !saved && (
        <span role="alert" className="sg:col-span-full sg:text-note sg:text-error">
          {error}
        </span>
      )}
    </>
  );
}
