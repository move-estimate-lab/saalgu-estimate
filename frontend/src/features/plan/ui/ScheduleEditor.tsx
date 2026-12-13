import type { EstimateForm } from '../../../entities/estimate/model/form';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { SegmentButton } from '../../../shared/ui/SegmentButton';
import { StorageDayFields } from './StorageDayFields';
import { useScheduleEditor } from '../hooks/useScheduleEditor';
import { MoveDateOptions } from './MoveDateOptions';
import { StoragePeriodField } from './ScheduleFields';
import { RequestedTimeInput } from './RequestedTimeInput';
import { scheduleRow } from './schedule-layout';
import { RideReply } from './RideReply';

type Props = {
  estimate: EstimateForm;
  surface: 'answer' | 'review';
  onChange(): void;
};

// Reserve the same space for either tab: two date/time rows and a
// duration (or its quote). Larger text can grow beyond that minimum.
const scheduleBody = [
  'sg:grid sg:min-h-[max(266px,14rem)] sg:[@media(min-height:640px)]:min-h-[max(294px,16rem)]',
  'sg:[@media(520px<height<568px)]:min-h-[max(238px,12.75rem)] sg:[@media(max-height:520px)]:min-h-[max(232px,calc(10rem+36px))]',
  'sg:@min-[34rem]/schedule:min-h-[144px]!',
  'sg:[&>*]:motion-safe:transition-opacity sg:[&>*]:motion-safe:duration-150 sg:[&>*]:motion-safe:starting:opacity-50',
].join(' ');

export function ScheduleEditor({ estimate, surface, onChange }: Props) {
  const { timing, storage, trip } = useScheduleEditor(estimate, onChange);
  const includeVan = surface === 'review' && trip.visible;
  return (
    <fieldset className="case-field-group sg:m-0 sg:min-w-0 sg:border-0 sg:p-0">
      <legend className="sg:sr-only">이사 일정·보관</legend>
      <div className="case-field-grid sg:@container/schedule sg:grid sg:gap-4 sg:[@media(max-height:639px)]:gap-1.5 sg:[@media(max-height:520px)]:gap-1!">
        <div
          role="group"
          data-schedule-tabs=""
          aria-label="짐 보관"
          className="sg:flex sg:gap-1 sg:rounded-control sg:bg-paper sg:p-1 sg:[@media(max-height:520px)]:py-0.5"
        >
          <SegmentButton aria-pressed={!timing.storage} onClick={timing.sameDay}>
            당일 이사
          </SegmentButton>
          <SegmentButton aria-pressed={timing.storage} onClick={timing.store}>
            보관 후 받기
          </SegmentButton>
        </div>
        <div className={scheduleBody}>
          {!timing.storage ? (
            <div key="same-day" className="sg:grid sg:gap-2 sg:[@media(min-height:640px)]:gap-4 sg:[@media(min-height:640px)]:has-[label]:grid-rows-[1fr_auto]">
              <MoveDateOptions estimate={estimate} onDefer={timing.defer} compact={includeVan} />
              {includeVan && (
                <RequestedTimeInput
                  layout="pickup"
                  estimate={estimate}
                  field="pickupTime"
                  onChange={trip.setTime}
                />
              )}
            </div>
          ) : (
            <div
              key="storage"
              className="case-storage-dates sg:grid sg:min-w-0 sg:content-start sg:@min-[34rem]/schedule:grid-cols-2 sg:@min-[34rem]/schedule:gap-x-4 sg:@min-[34rem]/schedule:[&>:last-child]:col-span-full sg:[--day-gap:var(--space-4)] sg:gap-(--day-gap) sg:[@media(max-height:639px)]:[--day-gap:6px] sg:[@media(max-height:520px)]:[--day-gap:3px]!"
            >
              <StorageDayFields
                estimate={estimate}
                appointment={storage.departure}
                onToday={storage.today}
                onDefer={timing.defer}
                onTimeChange={trip.setTime}
              />
              <StorageDayFields
                estimate={estimate}
                appointment={storage.arrival}
                onDefer={storage.deferPickup}
                onTimeChange={trip.setTime}
              />
              {storage.summary ? (
                <output className="sg:flex sg:min-h-[46px] sg:[@media(min-height:568px)]:my-2 sg:[@media(min-height:568px)]:min-h-[58px] sg:items-center sg:gap-2 sg:rounded-control sg:bg-paper sg:px-3 sg:py-1.5 sg:text-note sg:font-label sg:break-keep sg:@max-[16rem]/schedule:px-2 sg:@max-[16rem]/schedule:tracking-tight sg:@max-[16rem]/schedule:[&_svg]:hidden sg:[&_svg]:size-4 sg:[&_svg]:text-accent">
                  <ActionIcon name="box" />
                  {storage.summary}
                </output>
              ) : (
                <StoragePeriodField estimate={estimate} compact onChange={storage.duration} />
              )}
            </div>
          )}
        </div>
        {includeVan && (
          <div className={scheduleRow}>
            <span aria-hidden="true">트럭 동승</span>
            <RideReply estimate={estimate} mode="schedule" onSelect={trip.setRide} />
          </div>
        )}
      </div>
    </fieldset>
  );
}
