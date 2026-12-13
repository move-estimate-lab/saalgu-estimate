import { useId } from 'react';
import { Button } from '../../../shared/ui/Button';
import { dateLabel } from '../../../entities/schedule/model/date-label';

const calendarMark = (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M7 3v4m10-4v4M3 10h18" />
  </svg>
);

type Field = 'callDate' | 'pickupDate' | 'callPickupDate' | 'moveDate';
type CalendarDate = { field: Field; value: string; label: string; emptyLabel?: string };

export function DateField({ date, compact = false }: { date: CalendarDate; compact?: boolean }) {
  const { field, value, label, emptyLabel } = date;
  const descriptionId = useId();
  const binding =
    field === 'pickupDate'
      ? { 'data-field': 'pickupDate' }
      : field === 'callDate'
        ? { 'data-call': 'date' }
        : field === 'callPickupDate'
          ? { 'data-call': 'pickupDate' }
          : {};
  return (
    <Button
      variant="outline"
      type="button"
      className={
        'date-picker sg:flex sg:w-full sg:items-center sg:gap-2 sg:text-start sg:aria-invalid:border-error sg:[&_svg]:size-5 sg:[&_svg]:shrink-0 sg:[&_svg]:text-accent' +
        (compact
          ? ' sg:min-h-[46px]! sg:min-w-0 sg:@container/day sg:border-field! sg:aria-invalid:border-error! sg:gap-1.5! sg:px-2! sg:py-1! sg:text-base! sg:font-label! sg:[&_svg]:size-4! sg:@max-[7.25rem]/day:[&_svg]:hidden sg:compact-fields:flex-col sg:compact-fields:items-start sg:compact-fields:gap-0! sg:compact-fields:leading-tight sg:compact-fields:py-0.5! sg:compact-fields:[&_svg]:hidden!'
          : '')
      }
      data-tool="calendar"
      data-value={field}
      aria-labelledby={descriptionId + ' ' + descriptionId + '-purpose'}
      aria-haspopup="dialog"
      value={value}
      {...binding}
    >
      {calendarMark}
      <span
        className="sg:sr-only sg:compact-fields:not-sr-only sg:text-[min(0.75rem,14px)] sg:text-muted"
        id={descriptionId + '-purpose'}
      >
        {label}
      </span>
      <span
        id={descriptionId}
        data-date-label=""
        title={emptyLabel || undefined}
        className={emptyLabel ? 'sg:min-w-0 sg:max-w-full sg:truncate' : 'sg:min-w-0 sg:break-keep'}
      >
        {compact && value ? (
          <>
            <span className="sg:@max-[9rem]/day:sr-only">{dateLabel(value)}</span>
            <time dateTime={value} aria-hidden="true" className="sg:hidden sg:@max-[9rem]/day:inline sg:text-[clamp(14px,17cqw,1rem)]">
              {value}
            </time>
          </>
        ) : !value && emptyLabel ? (
          emptyLabel
        ) : (
          dateLabel(value)
        )}
      </span>
    </Button>
  );
}

export { calendarMark };
