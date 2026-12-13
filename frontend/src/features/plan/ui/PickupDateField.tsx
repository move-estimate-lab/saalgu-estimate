import type { EstimateForm } from '../../../entities/estimate/model/form';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { DateField } from '../../calendar/ui/DateField';

type Props = {
  estimate: Pick<EstimateForm, 'pickupDate' | 'pickupDeferred'>;
  field: 'pickupDate' | 'callPickupDate';
  surface?: 'chat' | 'form';
  onDefer?: () => void;
};

export function PickupDateField({ estimate, field, onDefer, surface = 'form' }: Props) {
  return (
    <div
      className={
        surface === 'chat'
          ? 'date-line sg:grid sg:gap-3'
          : 'date-line sg:grid sg:grid-cols-[minmax(0,1fr)_auto] sg:items-stretch sg:gap-2'
      }
    >
      <DateField date={{ field, value: estimate.pickupDate || '', label: '짐 받는 날' }} />
      {surface === 'chat' ? (
        <ReplyChoice
          data-act={onDefer ? undefined : 'pickupLater'}
          onClick={onDefer}
          aria-description="짐 받는 날"
          aria-pressed={!!estimate.pickupDeferred}
        >
          <ActionIcon name="clock" />
          아직 미정이에요
        </ReplyChoice>
      ) : (
        <OptionButton
          variant="chip"
          className="sg:justify-self-end sg:[&_svg]:size-4"
          data-act={onDefer ? undefined : 'pickupLater'}
          onClick={onDefer}
          aria-label="받는 날 미정"
          aria-pressed={!!estimate.pickupDeferred}
        >
          <ActionIcon name="clock" />
          미정
        </OptionButton>
      )}
    </div>
  );
}
