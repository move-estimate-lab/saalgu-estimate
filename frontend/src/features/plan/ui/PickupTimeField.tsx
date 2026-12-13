import { truck } from '@move-estimate-lab/quote-domain';
import { estimateLimits, needsPickupTime } from '@move-estimate-lab/quote-domain/estimate-record';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { textValue } from '../../../shared/model/text';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { TextInput } from '../../../shared/ui/TextInput';
import type { FormBinding } from '../../estimate/model/form';
import { offersPickup, rideAnswer, type RideChoice } from '../../../entities/plan/model/van-trip';
import { RideReply } from './RideReply';

type Props = {
  data: EstimateForm;
  layout?: 'schedule' | 'disclosure';
  attr?: FormBinding;
  onTime?: (value: string) => void;
  onRide?: (value: RideChoice) => void;
};

export function PickupTimeField({ data, layout = 'disclosure', attr, onTime, onRide }: Props) {
  const van = data.size === truck;
  const inline = layout === 'schedule' && van;
  const fields = (
    <>
      <label
        className={
          inline
            ? 'sg:col-span-full sg:grid sg:grid-cols-subgrid sg:items-center'
            : 'sg:grid sg:gap-1 sg:text-note'
        }
      >
        <span>{inline ? '픽업 시간' : '희망 픽업 시간'}</span>
        <TextInput
          {...(attr && { [attr]: 'pickupTime' })}
          onChange={onTime && ((event) => onTime(event.currentTarget.value))}
          maxLength={estimateLimits.pickupTime}
          placeholder={inline ? '예) 오전 8시 (선택)' : '예) 오후 6시 이후'}
          defaultValue={textValue(data.pickupTime)}
        />
      </label>
      {inline && <span aria-hidden="true">트럭 동승</span>}
      {van && <RideReply estimate={data} mode={inline ? 'schedule' : 'field'} onSelect={onRide} />}
    </>
  );

  if (inline) {
    return (
      <div className="pickup-time sg:mt-4 sg:grid sg:grid-cols-[auto_minmax(0,1fr)] sg:items-center sg:gap-3 sg:border-t sg:border-divider sg:pt-4 sg:text-note sg:font-label sg:[@media(max-height:660px)]:mt-2 sg:[@media(max-height:660px)]:gap-y-1 sg:[@media(max-height:660px)]:border-0 sg:[@media(max-height:660px)]:pt-0">
        {fields}
      </div>
    );
  }
  return (
    <details
      className="pickup-time sg:mt-3 sg:border-t sg:border-divider"
      hidden={!offersPickup(data)}
      open={Boolean(data.pickupTime || rideAnswer(data) || needsPickupTime(data))}
    >
      <DisclosureSummary variant="muted">
        {van ? '픽업 시간·동승 요청 (선택)' : '픽업 시간 (선택)'}
      </DisclosureSummary>
      <div className="sg:grid sg:gap-2 sg:pb-2">{fields}</div>
    </details>
  );
}
