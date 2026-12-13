import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { CaseSidebarSection } from './CaseSidebarSection';
import { SegmentButton } from '../../../shared/ui/SegmentButton';
import { Button } from '../../../shared/ui/Button';
import { phoneLabel } from '../../../entities/contact/model/phone';
import { staffStatuses } from '../contracts/request';
import type { StaffCase } from '../model/active-case';
import { useCaseSession } from '../hooks/useCaseSession';
import { useStaffStatus } from '../hooks/useStaffStatus';
import { useCaseRemoval } from '../hooks/useCaseRemoval';

export function CaseControls() {
  const { header: record } = useCaseSession();
  const status = useStaffStatus();
  return (
    <CaseSidebarSection heading className="case-heading">
      <div className="case-person sg:flex sg:flex-wrap sg:items-center sg:justify-between sg:gap-2 sg:min-[800px]:grid sg:min-[800px]:justify-start sg:min-[800px]:gap-1">
        <strong className="sg:min-w-0 sg:text-[21px] sg:wrap-anywhere sg:font-label sg:leading-snug">
          {record.name}
        </strong>
        <a className="sg:w-fit sg:text-muted sg:tabular-nums sg:no-underline" href={'tel:' + record.phone}>
          {phoneLabel(record.phone)}
        </a>
      </div>
      {record.contactTime && (
        <small className="sg:text-note sg:leading-normal sg:text-muted sg:wrap-anywhere">
          희망 연락 시간 · {record.contactTime}
        </small>
      )}
      <span className="case-status-label sg:text-[13px] sg:font-label sg:text-muted">
        {status.error ? (
          <span role="alert" className="sg:text-error">
            {status.error}
          </span>
        ) : (
          '상담 상태'
        )}
      </span>
      <div
        className="staff-status sg:grid sg:grid-cols-3 sg:gap-0.5 sg:rounded-control sg:bg-paper sg:p-1"
        role="group"
        aria-label="상담 상태"
      >
        {staffStatuses.map((value) => (
          <SegmentButton
            key={value}
            type="button"
            disabled={status.pending}
            aria-pressed={status.value === value}
            onClick={() => status.select(value)}
          >
            {value}
          </SegmentButton>
        ))}
      </div>
    </CaseSidebarSection>
  );
}

export function CaseManagement({ record }: { record: StaffCase }) {
  const { error, pending, remove } = useCaseRemoval(record.owner);
  return (
    <>
      {record.photos.length > 0 && (
        <details className="requests sg:order-3 sg:m-0 sg:min-[800px]:order-none">
          <DisclosureSummary>첨부 사진 {record.photos.length}장</DisclosureSummary>
          {record.photos.map((src, i) => (
            <img
              key={i}
              className="staff-photo sg:block sg:max-w-full sg:max-h-[360px] sg:object-contain"
              alt={'첨부 사진 ' + (i + 1)}
              src={src}
            />
          ))}
        </details>
      )}
      <div className="case-delete sg:order-3 sg:min-[800px]:order-none">
        <Button variant="text" size="compact" type="button" disabled={pending} onClick={remove}>
          접수 삭제
        </Button>
        {error && (
          <p role="alert" className="sg:m-0 sg:text-error">
            {error}
          </p>
        )}
      </div>
    </>
  );
}
