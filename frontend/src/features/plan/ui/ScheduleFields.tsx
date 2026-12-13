import { usePlanChoice } from '../hooks/usePlanChoice';
import { FeedbackSlot } from '../../../shared/ui/FeedbackSlot';
import { TextInput } from '../../../shared/ui/TextInput';
import { Button } from '../../../shared/ui/Button';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { useId, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import type { ActionIconName } from '../../../shared/ui/ActionIcon';
import { kitchenPacking } from '../../../entities/plan/model/kitchen-packing';
import { DateField, calendarMark } from '../../calendar/ui/DateField';
import { hasStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { FormSurface, BoundEstimateField } from '../../estimate/model/form';
import { storageHint } from '../../../entities/schedule/services/storage';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { dateLabel } from '../../../entities/plan/model/display';
import { kitchenChoiceLabel, staffLabels, staffOptions, storageTimingAnswer } from '../../../entities/plan/model/catalog';
import { staffPriceHint } from '../price-labels';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { vehicleOnly } from '@move-estimate-lab/quote-domain';
import { textValue } from '../../../shared/model/text';
import { scheduleRow } from './schedule-layout';
import { PickupDateField } from './PickupDateField';

function StoragePeriodField({ estimate, attr, onChange, compact = false }: {
  estimate: EstimateForm;
  attr?: BoundEstimateField['attr'];
  onChange?(value: string): void;
  compact?: boolean;
}) {
  const inputId = useId();
  const id = attr === 'data-call' ? 'callStoragePeriod' : attr === 'data-field' ? 'storagePeriod' : inputId;
  return (
    <div
      data-panel-field-group={compact ? '' : undefined}
      className={compact
        ? scheduleRow + ' rough-period sg:[@container_fields_(max-height:180px)]:min-h-[100cqh]'
        : 'rough-period sg:mb-4'}
      hidden={Boolean(estimate.date && estimate.pickupDate)}
    >
      <label htmlFor={id} className={compact ? undefined : 'period-label sg:mb-1 sg:block sg:font-label'}>
        <span className={compact ? 'sg:[@media(max-height:567px)]:sr-only' : undefined}>예상 </span>보관 기간
        <span className={compact ? 'sg:sr-only' : 'sg:font-normal sg:text-muted'}> (선택)</span>
      </label>
      <TextInput
        className="sg:w-full sg:compact-fields:py-1!"
        id={id}
        maxLength={estimateLimits.text}
        {...(attr && {[attr]: 'storagePeriod'})}
        onChange={onChange && (e => onChange(e.currentTarget.value))}
        placeholder={compact ? '예) 2주 (선택)' : '예) 10일, 2주, 한 달'}
        defaultValue={textValue(estimate.storagePeriod)}
      />
    </div>
  );
}

function storageResult(data) {
  return (
    <output
      className="storage-result sg:my-2 sg:block sg:text-note sg:leading-normal sg:font-action sg:text-muted sg:break-keep sg:[&.has-error]:text-error"
      aria-live="polite"
    >
      {textValue(storageHint(data))}
    </output>
  );
}

function pickupLine(data, attr) {
  return <PickupDateField estimate={data} field={attr === 'data-call' ? 'callPickupDate' : 'pickupDate'} />;
}

function StorageFields({ data, attr }: BoundEstimateField) {
  return (
    <>
      <h2>짐 받는 날 (선택)</h2>
      {pickupLine(data, attr)}
      <StoragePeriodField estimate={data} attr={attr} />
      {storageResult(data)}
    </>
  );
}
type ScheduleChoiceProps = ComponentPropsWithoutRef<'button'> & {
  icon: ActionIconName;
  children: ReactNode;
};

export function ScheduleChoice({ icon, children, className = '', ...props }: ScheduleChoiceProps) {
  return (
    <OptionButton
      {...props}
      variant="row"
      className={`sg:min-h-[54px] sg:[@media(max-height:620px)]:min-h-touch sg:[@media(max-height:620px)]:py-1! sg:[&_svg:first-child]:text-accent sg:[&_svg:last-child]:text-muted sg:[&_svg]:size-5 sg:[&_svg:last-child]:size-4 ${className}`}
    >
      <ActionIcon name={icon} />
      <span className="sg:min-w-0 sg:flex-1">{children}</span>
      <ActionIcon name={props['aria-pressed'] === true ? 'check' : 'next'} />
    </OptionButton>
  );
}

function AddStorageChoice() {
  const choose = usePlanChoice();
  return <ScheduleChoice icon="box" data-act="addStorage"
    onClick={choose({ kind: 'storage', enabled: true })}>{storageTimingAnswer.label}</ScheduleChoice>;
}

function MoveDateField({
  data,
  surface = 'estimate',
  allowDefer = false,
}: {
  data: EstimateForm;
  surface?: FormSurface | 'schedule' | 'chat';
  allowDefer?: boolean;
}) {
  if (surface === 'consultation')
    return (
      <label>
        <span data-start-label="">{hasStorage(data) ? '짐을 맡기는 날' : '이사 날짜'}</span>
        <DateField
          date={{ field: 'callDate', value: data.date || '', label: hasStorage(data) ? '짐을 맡기는 날' : '이사 날짜' }}
        />
      </label>
    );
  const value = data.date ? dateLabel(data.date) : data.period || (data.dateDeferred ? '날짜 미정' : '');
  if (surface === 'schedule' || surface === 'chat') {
    const scheduled = !!(data.date || data.period);
    const undecided = !scheduled && !!data.dateDeferred;
    const deferAction = vehicleOnly(data) && !scheduled && !undecided ? 'continueTrip' : 'deferDate';
    return (
      <div
        className={surface === 'chat' ? 'move-timing sg:grid sg:gap-2' : 'move-timing sg:mt-4 sg:grid sg:gap-2 sg:[@media(max-height:620px)]:mt-2 sg:[@media(max-height:620px)]:gap-1'}
        data-awaiting-choice={allowDefer || undefined}
      >
        <ScheduleChoice
          icon="date"
          id="dateValue"
          data-tool="calendar"
          aria-haspopup="dialog"
        >
          이사 당일에 받아요
          {scheduled && (
            <small className="sg:mt-1 sg:block sg:text-note sg:text-muted">{textValue(value)}</small>
          )}
        </ScheduleChoice>
        <AddStorageChoice />
        <ScheduleChoice
          icon="clock"
          className="date-undecided"
          data-act={deferAction}
          aria-pressed={undecided}
        >
          아직 미정이에요
        </ScheduleChoice>
      </div>
    );
  }
  const exact = (
    <Button
      variant="outline"
      type="button"
      className="sg:flex sg:w-full sg:items-center sg:gap-2 sg:text-start sg:[&_svg]:size-5 sg:[&_svg]:text-accent"
      id="dateValue"
      aria-description={hasStorage(data) ? '짐 맡기는 날' : '이사 날짜'}
      data-tool="calendar"
      aria-haspopup="dialog"
    >
      {calendarMark}
      <span>{textValue(value || '날짜 선택')}</span>
      {value ? (
        <span className="sg:ml-auto" aria-hidden="true">
          ›
        </span>
      ) : (
        ''
      )}
    </Button>
  );
  return (
    <>
      <div className="schedule-entry">{exact}</div>
      <FeedbackSlot />
    </>
  );
}
export function KitchenChoices({ data, compact = false }: { data: EstimateForm; compact?: boolean }) {
  const choose = usePlanChoice();
  const staff = kitchenPacking.read(data);
  return (
      <div className={compact ? "sg:grid sg:grid-cols-3 sg:gap-1" : "stack sg:grid sg:gap-2"}>
        {staffOptions.map((value) => (
          <OptionButton
            variant="row"
            className={compact ? "sg:justify-center sg:px-1! sg:text-center sg:text-[14px]" : undefined}
            key={value}
            onClick={choose({ kind: 'kitchen', value })}
            data-key="staff"
            data-value={value}
            aria-pressed={staff === value}
          >
            <span>{compact ? kitchenChoiceLabel(value) : staffLabels[value]}</span>
            {compact || value === '상담 후 결정' ? (
              ''
            ) : (
              <small className="staff-fee sg:ml-auto sg:text-note sg:whitespace-nowrap">
                {textValue(staffPriceHint(value, data))}
              </small>
            )}
          </OptionButton>
        ))}
      </div>
  );
}
function KitchenPackingField({ data, layout }: { data: EstimateForm; layout: 'question' | 'edit' | 'summary' | 'chat' | 'sheet' }) {
  const titleId = useId();
  if (!kitchenPacking.applies(data)) return null;
  const compact = layout === 'summary' || layout === 'sheet';
  return (
    <section id="staffChoices" data-layout={layout === 'chat' ? 'question' : layout} aria-labelledby={layout === 'chat' ? 'chat-question' : titleId}
      className={layout === 'edit'
        ? 'sg:mb-2 sg:rounded-control sg:bg-surface sg:p-3'
        : layout === 'summary' ? 'sg:mb-5 sg:[@media(max-height:540px)]:mb-3' : undefined}>
      {layout !== 'chat' && <h2 id={titleId} className="sg:m-0 sg:mb-2 sg:flex sg:items-baseline sg:justify-between sg:gap-2 sg:text-[16px] sg:font-label">
        {layout === 'question' ? '주방 짐과 옷은 누가 포장할까요?' : '주방 짐·옷 포장'}
        {!compact && <small className="sg:text-note sg:font-normal sg:text-muted">예상 이사 비용</small>}
      </h2>}
      <KitchenChoices data={data} compact={compact} />
    </section>
  );
}
export { PickupTimeField } from './PickupTimeField';
export {
  StoragePeriodField,
  storageResult,
  pickupLine,
  StorageFields,
  MoveDateField,
  KitchenPackingField,
};
