import type { EstimateForm } from '../../../entities/estimate/model/form';
import { type TripTime, tripEntry } from '../../../entities/schedule/model/requested-time';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { scheduleRow } from './schedule-layout';
import { TextInput } from '../../../shared/ui/TextInput';
import type { FormBinding } from '../../estimate/model/form';

type Props = {
  estimate: EstimateForm;
  field: TripTime;
  attr?: FormBinding;
  layout: 'beside' | 'paired' | 'pickup';
  onChange?(field: TripTime, value: string): void;
};

export function RequestedTimeInput({ estimate, field, attr, layout, onChange }: Props) {
  const entry = tripEntry(estimate, field);
  const paired = layout === 'paired';
  return (
    <label
      data-panel-field-group={paired ? undefined : ''}
      className={
        paired
          ? 'sg:@container/time sg:relative sg:flex sg:min-w-0 sg:items-center sg:[&>svg]:pointer-events-none sg:[&>svg]:absolute sg:[&>svg]:left-2.5 sg:[&>svg]:size-4 sg:[&>svg]:text-muted sg:@max-[7.75rem]/time:[&>svg]:hidden'
          : layout === 'pickup' ? scheduleRow
            : 'sg:grid sg:min-w-0 sg:grid-cols-[auto_minmax(0,1fr)] sg:items-center sg:gap-3 sg:text-note sg:font-action sg:text-muted'
      }
    >
      {paired ? (
        <>
          <span className="sg:sr-only">{entry.label}</span>
          <ActionIcon name="clock" />
        </>
      ) : layout === 'pickup' ? (
        <span><span className="sg:[@media(max-height:567px)]:sr-only">희망 </span>픽업 시간</span>
      ) : entry.label}
      <TextInput
        className={paired ? 'sg:pl-8! sg:pr-2! sg:compact-fields:py-1! sg:@max-[7.75rem]/time:pl-2! sg:[&:not(:focus)]:text-ellipsis' : undefined}
        {...(attr && { [attr]: field })}
        maxLength={entry.maxLength}
        placeholder={paired ? entry.timeLabel : entry.example}
        defaultValue={estimate[field] ?? ''}
        onChange={onChange && ((event) => onChange(field, event.currentTarget.value))}
      />
    </label>
  );
}
