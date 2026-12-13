import { Button } from '../../../shared/ui/Button';
import { today } from '../../../entities/schedule/model/dates';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { DeferStorageStart } from './DeferStorageStart';
import { PlanTitle } from './PlanTitle';
import { truck } from '@move-estimate-lab/quote-domain';
import { RideReply } from './RideReply';
import { RequestedTimeInput } from './RequestedTimeInput';
import { MoveDateField, pickupLine, StoragePeriodField, storageResult } from './ScheduleFields';

export function StoreToday({data,onSelect}: {data: EstimateForm; onSelect?: () => void}) {
  return (
    <Button
      variant="link"
      type="button"
      className={onSelect ? "text-action action-text-accent sg:-my-2" : "text-action action-text-accent"}
      data-act={onSelect ? undefined : 'storeToday'}
      onClick={onSelect}
      aria-pressed={data.date === today()}
    >
      오늘
    </Button>
  );
}

export function StorageSchedule({ data }: { data: EstimateForm }) {
  return (
    <>
      <PlanTitle illustration="date">언제부터 언제까지 맡기세요?</PlanTitle>
      <div className="storage-dates sg:mt-3 sg:grid sg:gap-2 sg:[&_h2]:my-0 sg:[&_h2]:text-[17px] sg:[&_h2]:font-label sg:[&>h2]:mt-3 sg:[&_[data-feedback-slot]:empty]:hidden">
        <div className="storage-start-heading sg:flex sg:items-center sg:justify-between sg:gap-2">
          <h2>짐 맡기는 날</h2>
          <StoreToday data={data} />
        </div>
        <div className="sg:grid sg:grid-cols-[minmax(0,1fr)_auto] sg:items-stretch sg:gap-2 sg:[&_[data-feedback-slot]]:col-span-full sg:[&_.schedule-entry]:m-0">
          <MoveDateField data={data} />
          <DeferStorageStart estimate={data} />
        </div>
        <RequestedTimeInput layout="beside" estimate={data} field="pickupTime" attr="data-field" />
        <h2>짐 받는 날</h2>
        {pickupLine(data, 'data-field')}
        <RequestedTimeInput layout="beside" estimate={data} field="deliveryTime" attr="data-field" />
      </div>
      {data.size === truck && <RideReply estimate={data} mode="field" />}
      <div className="storage-estimate">
        {storageResult(data)}
        <StoragePeriodField estimate={data} attr="data-field" />
      </div>
    </>
  );
}
