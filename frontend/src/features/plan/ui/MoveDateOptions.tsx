import type { EstimateForm } from '../../../entities/estimate/model/form';
import { dateLabel } from '../../../entities/schedule/model/date-label';
import { ScheduleChoice } from './ScheduleFields';

export function MoveDateOptions({
  estimate,
  onDefer,
  compact = false,
}: {
  estimate: EstimateForm;
  onDefer(): void;
  compact?: boolean;
}) {
  const { date, period, dateDeferred } = estimate;
  return (
    <div
      className={
        'sg:grid sg:grid-rows-[auto_repeat(3,1fr)] sg:@min-[34rem]/schedule:grid-cols-3 sg:@min-[34rem]/schedule:grid-rows-[auto_1fr] sg:@min-[34rem]/schedule:[&>span]:col-span-full sg:@min-[34rem]/schedule:[&>button]:px-2! sg:@min-[34rem]/schedule:[&>button]:gap-1! ' +
        (compact ? 'sg:gap-1.5 sg:[&>button]:min-h-touch! sg:[&>button]:py-1!' : 'sg:gap-2.5')
      }
      role="group"
      aria-label="이사 날짜"
    >
      <span className="sg:font-label">이사 날짜</span>
      <ScheduleChoice
        icon="date"
        data-tool="calendar"
        data-value="moveDate"
        aria-haspopup="dialog"
        aria-pressed={!!date}
      >
        {date ? dateLabel(date) : '날짜 선택'}
      </ScheduleChoice>
      <ScheduleChoice
        icon="clock"
        data-tool="calendar"
        data-value="period"
        aria-haspopup="dialog"
        aria-pressed={!!period}
      >
        <span className="sg:block sg:truncate" title={period || undefined}>
          {period || '대략적인 시기'}
        </span>
      </ScheduleChoice>
      <ScheduleChoice icon="pause" aria-pressed={!date && !period && !!dateDeferred} onClick={onDefer}>
        아직 미정이에요
      </ScheduleChoice>
    </div>
  );
}
