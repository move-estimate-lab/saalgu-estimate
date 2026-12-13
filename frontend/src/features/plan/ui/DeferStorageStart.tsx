import type { EstimateForm } from '../../../entities/estimate/model/form';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { OptionButton } from '../../../shared/ui/OptionButton';

type Props = {
  estimate: Pick<EstimateForm, 'dateDeferred' | 'period'>;
  onDefer?: () => void;
};

export function DeferStorageStart({ estimate, onDefer }: Props) {
  return (
    <OptionButton
      type="button"
      variant="chip"
      aria-label="짐 맡기는 날 미정"
      aria-pressed={!!estimate.dateDeferred && !estimate.period}
      className="sg:col-start-2 sg:row-start-1 sg:[&_svg]:size-4"
      data-act={onDefer ? undefined : 'deferDate'}
      onClick={onDefer}
    >
      <ActionIcon name="clock" />
      미정
    </OptionButton>
  );
}
