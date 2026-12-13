import { dialogTrigger } from '../../../shared/panels/dialog-trigger';
import { Button } from '../../../shared/ui/Button';
import { caseSectionView, type GeneralSection } from '../model/case-section';
import { useCaseSession } from '../hooks/useCaseSession';

export function CaseEditButton({ section }: { section: GeneralSection }) {
  const session = useCaseSession();
  const { title } = caseSectionView({ kind: section });
  return (
    <Button
      variant="link"
      size="compact"
      type="button"
      aria-haspopup="dialog"
      className="case-section-edit sg:m-0 sg:w-fit sg:in-[.case-sheet-section]:absolute sg:in-[.case-sheet-section]:top-1 sg:in-[.case-sheet-section]:right-0"
      aria-label={title + ' 수정'}
      onClick={dialogTrigger(() => session.open({ kind: section }))}
    >
      수정
    </Button>
  );
}
