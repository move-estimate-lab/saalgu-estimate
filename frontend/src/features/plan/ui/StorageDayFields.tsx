import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { TripTime, StorageAppointment } from '../../../entities/schedule/model/requested-time';
import { Button } from '../../../shared/ui/Button';
import { DateField } from '../../calendar/ui/DateField';
import { RequestedTimeInput } from './RequestedTimeInput';

type Props = {
  estimate: EstimateForm;
  appointment: StorageAppointment;
  onDefer(): void;
  onTimeChange(field: TripTime, value: string): void;
  onToday?(): void;
};

const shortcut = [
  'sg:flex sg:min-w-touch sg:items-center sg:justify-center sg:px-0! sg:text-note sg:font-label',
  'sg:[&>span]:rounded-full sg:[&>span]:border sg:[&>span]:border-divider sg:[&>span]:px-3 sg:[&>span]:py-1.5 sg:@max-[16rem]/schedule:[&>span]:px-2',
  'sg:hover:[&>span]:border-focus sg:aria-pressed:text-accent sg:aria-pressed:[&>span]:border-focus sg:aria-pressed:[&>span]:bg-peach',
].join(' ');

export function StorageDayFields({ estimate, appointment, onToday, onDefer, onTimeChange }: Props) {
  return (
    <div
      role="group"
      data-panel-field-group=""
      aria-label={appointment.day}
      className="sg:relative sg:grid sg:min-w-0 sg:content-center sg:gap-1 sg:pl-5 sg:[@container_fields_(max-height:180px)]:min-h-[100cqh] sg:first:before:absolute sg:first:before:top-[22px] sg:first:before:-bottom-[calc(22px+var(--day-gap))] sg:first:before:left-[5px] sg:first:before:w-0.5 sg:first:before:bg-divider sg:[@container_fields_(max-height:180px)]:before:hidden sg:[@media(max-height:620px)]:gap-0"
    >
      <div className="sg:flex sg:min-h-touch sg:items-center sg:gap-1.5">
        <span
          className={
            'sg:absolute sg:left-0 sg:size-3 sg:rounded-full sg:ring-4 sg:ring-surface ' +
            (appointment.time === 'pickupTime' ? 'sg:bg-focus' : 'sg:border-2 sg:border-ink sg:bg-surface')
          }
          aria-hidden="true"
        />
        <span className="sg:mr-auto sg:text-base sg:font-action">{appointment.day}</span>
        {onToday && (
          <Button
            type="button"
            variant="text"
            className={shortcut}
            onClick={onToday}
            aria-pressed={appointment.isToday}
          >
            <span>오늘</span>
          </Button>
        )}
        <Button
          type="button"
          variant="text"
          className={shortcut}
          onClick={onDefer}
          aria-label={appointment.deferLabel}
          aria-pressed={appointment.deferred}
        >
          <span>날짜 미정</span>
        </Button>
      </div>
      <div
        data-panel-field-row=""
        className="sg:grid sg:min-w-0 sg:items-center sg:compact-fields:min-h-[100cqh] sg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] sg:gap-2 sg:@max-[20rem]/schedule:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] sg:@max-[11.5rem]/schedule:grid-cols-1 sg:inline-close:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]!"
      >
        <DateField date={appointment.calendar} compact />
        <RequestedTimeInput estimate={estimate} field={appointment.time} layout="paired" onChange={onTimeChange} />
      </div>
    </div>
  );
}
