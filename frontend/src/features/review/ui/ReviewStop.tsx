import { dialogTrigger } from '../../../shared/panels/dialog-trigger';
import type { ReactNode } from 'react';
import type { StopChoiceEdit } from '../../../entities/address/model/stop-prompts';
import type { ReviewStopModel, StopFact } from '../../../entities/estimate/adapter/stops';
import { editCommand, stageForStop } from '../../navigation/model/stages';
import { EstimateRow, EstimateRowChevron } from './EstimateRow';
import { Button } from '../../../shared/ui/Button';
import { ReviewRoute } from './ReviewRoute';

export type StopField =
  | { kind: 'address' | 'floor' | 'transport'; index: ReviewStopModel['index'] }
  | StopChoiceEdit;

function StopRow({
  label,
  prefix,
  command,
  editLabel,
  onEdit,
  children,
}: {
  label: string;
  prefix?: string;
  command?: string;
  editLabel?: string;
  onEdit?: () => void;
  children: ReactNode;
}) {
  return (
    <EstimateRow
      stop
      label={
        <>
          {prefix && <span className="sg:sr-only">{prefix} </span>}
          {label}
        </>
      }
      action={command}
      editLabel={editLabel}
      onEdit={onEdit}
    >
      {children}
    </EstimateRow>
  );
}

export function ReviewStopFact({
  fact,
  readOnly = true,
  onEdit,
}: { fact: StopFact; readOnly?: boolean; onEdit?: () => void }) {
  return (
    <StopRow label={fact.label} command={readOnly || onEdit ? undefined : fact.prompt?.edit.action}
      editLabel={fact.prompt && fact.prompt.edit.label + ' 수정'} onEdit={onEdit}>
      <span className="sg:whitespace-pre-line">{fact.value}</span>
    </StopRow>
  );
}

export function ReviewStop({
  stop,
  readOnly = false,
  children,
  onEdit,
}: {
  stop: ReviewStopModel;
  readOnly?: boolean;
  children?: ReactNode;
  onEdit?: (field: StopField) => void;
}) {
  const { index, label, address, floor, transport, facts, meeting } = stop;
  if (stop.empty && !readOnly && !onEdit) {
    return (
      <ReviewRoute.Stop origin={index === 0}>
        <button type="button" data-act={editCommand(stageForStop(index))} aria-label={label + ' 주소 입력'}
          className="review-stop-address empty-stop sg:grid sg:min-h-touch sg:w-full sg:grid-cols-[var(--estimate-label)_minmax(0,1fr)_12px] sg:items-start sg:gap-2 sg:py-2.5 sg:text-left sg:leading-6">
          <b className="sg:text-[.94em] sg:text-muted">{label}</b>
          <span className="sg:text-accent sg:font-action">주소 입력</span>
          <EstimateRowChevron />
        </button>
      </ReviewRoute.Stop>
    );
  }
  return (
    <ReviewRoute.Stop origin={index === 0}>
      <div className="review-stop-heading">
        <div className="review-stop-caption sg:flex sg:min-h-[calc(2*var(--row-centre))] sg:items-center sg:justify-between sg:gap-2 sg:text-[.9em] sg:text-muted">
          <b>{label}</b>
          {!readOnly && stop.unitAction && (
            <Button
              variant="link"
              type="button"
              className="unit-shortcut sg:m-0"
              data-act={'unit' + index}
              aria-label={label + ' ' + stop.unitAction}
            >
              {stop.unitAction} ›
            </Button>
          )}
        </div>
        {readOnly && !onEdit ? (
          <strong className="review-stop-address sg:block sg:w-full sg:border-0 sg:bg-transparent sg:px-0 sg:text-start sg:text-[1.1em] sg:font-[650] sg:leading-[1.5] sg:break-keep sg:[overflow-wrap:anywhere]">
            {address.join(' · ')}
          </strong>
        ) : (
          <button
            type="button"
            aria-label={onEdit ? label + ' 수정' : label + ' 주소 수정 · ' + address.join(' · ')}
            aria-description={onEdit ? address.join(' · ') : undefined}
            aria-haspopup={onEdit ? 'dialog' : undefined}
            data-act={onEdit ? undefined : editCommand(stageForStop(index))}
            onClick={onEdit && dialogTrigger(() => onEdit({ kind: 'address', index }))}
            className="review-stop-address sg:grid sg:min-h-touch sg:w-full sg:min-w-0 sg:grid-cols-[minmax(0,1fr)_12px] sg:content-center sg:items-start sg:gap-x-2 sg:border-0 sg:bg-transparent sg:px-0 sg:py-1.5 sg:text-start sg:text-[1.1em] sg:font-[650] sg:leading-[1.5]"
          >
            <span className="sg:min-w-0 sg:break-keep sg:[overflow-wrap:anywhere]">
              {address.join(' · ')}
            </span>
            <EstimateRowChevron />
          </button>
        )}
      </div>
      {floor && (
        <StopRow
          label="층수"
          prefix={label}
          command={readOnly || onEdit ? undefined : 'editFloor' + index}
          editLabel={onEdit ? label + ' 층수 수정' : '층수 수정'}
          onEdit={onEdit ? () => onEdit({ kind: 'floor', index }) : undefined}
        >
          {floor}
        </StopRow>
      )}
      {transport && (
        <StopRow
          label={transport.label}
          prefix={label}
          command={readOnly || onEdit ? undefined : 'transport' + index}
          editLabel={onEdit ? label + ' 운반 수정' : '운반 수정'}
          onEdit={onEdit ? () => onEdit({ kind: 'transport', index }) : undefined}
        >
          {transport.value}
        </StopRow>
      )}
      {facts?.map((row) => {
        const { prompt } = row;
        return (
          <ReviewStopFact key={prompt?.id ?? row.label} fact={row} readOnly={readOnly}
            onEdit={onEdit && prompt ? () => onEdit({ kind: 'stopChoice', prompt }) : undefined} />
        );
      })}
      {!readOnly && transport && (
        <Button
          variant="text"
          type="button"
          data-act={'carryDetails' + index}
          className="link stop-details-link sg:inline-flex sg:items-center sg:gap-1 sg:px-0 sg:text-[13px] sg:font-normal sg:no-underline sg:hover:underline"
        >
          {label} {stop.detailsLabel} <span aria-hidden="true">›</span>
        </Button>
      )}
      {readOnly && meeting?.unit && <StopRow label="상세 주소">{meeting.unit}</StopRow>}
      {readOnly && meeting?.place && <StopRow label="만날 곳">{meeting.place}</StopRow>}
      {!readOnly && meeting && children}
    </ReviewRoute.Stop>
  );
}
