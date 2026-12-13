import { useRequestList } from '../hooks/useRequestList';
import type { StaffRequestSummary } from '../contracts/request';
import { TextInput } from '../../../shared/ui/TextInput';
import { StaffListHeading } from './StaffListHeading';
import { ActionIcon } from '../../../shared/ui/ActionIcon';

export function RequestList({
  requests,
  children,
  initialFilter,
  onFilter,
}: {
  children?: React.ReactNode;
  requests: StaffRequestSummary[];
  initialFilter: string;
  onFilter: (filter: string) => void;
}) {
  const { filter, changeFilter, entries, hasMatches } = useRequestList(
    requests,
    initialFilter,
    onFilter,
  );
  return (
    <>
      <StaffListHeading count={requests.length} />
      {children}
      {entries.length ? (
        <>
          <label className="staff-search sg:relative sg:flex sg:items-center sg:my-4 sg:[&_svg]:absolute sg:[&_svg]:start-3 sg:[&_svg]:size-5 sg:[&_svg]:text-muted sg:[&_svg]:pointer-events-none">
            <ActionIcon name="search" />
            <TextInput className="sg:ps-[44px]"
              id="staffFilter"
              type="search"
              aria-label="신청 검색"
              placeholder="접수 번호, 이사 방식, 상담 상태 검색"
              autoComplete="off"
              value={filter}
              onChange={(event) => {
                changeFilter(event.target.value);
              }}
            />
          </label>
          <div className="staff-list sg:overflow-hidden sg:rounded-2xl sg:border sg:border-divider sg:bg-surface">
            <div className="staff-list-head sg:hidden sg:min-[760px]:grid sg:grid-cols-[minmax(0,1fr)_minmax(15rem,32%)_90px_16px] sg:items-center sg:gap-4 sg:bg-paper sg:px-4 sg:py-3 sg:text-[13px] sg:font-label sg:text-muted sg:[&>span:last-child]:text-center" aria-hidden="true">
              <span>신청 내용</span>
              <span>접수 번호 · 접수 일시</span>
              <span>상담 상태</span>
            </div>
            {entries.map((entry) => (
              <button
                type="button"
                key={entry.id}
                className="staff-row sg:grid sg:[&[hidden]]:hidden sg:w-full sg:cursor-pointer sg:grid-cols-[minmax(0,1fr)_auto_16px] sg:items-center sg:gap-x-2.5 sg:gap-y-1.5 sg:m-0 sg:rounded-none sg:border-0 sg:border-b sg:border-solid sg:border-divider sg:bg-surface sg:p-4 sg:text-start sg:text-ink sg:last:border-b-0 sg:hover:bg-peach sg:focus-visible:-outline-offset-2 sg:aria-disabled:cursor-progress sg:min-[760px]:grid-cols-[minmax(0,1fr)_minmax(15rem,32%)_90px_16px] sg:min-[760px]:gap-4 sg:[&>svg]:[grid-area:1/3/3/4] sg:min-[760px]:[&>svg]:[grid-area:1/4] sg:[&>svg]:size-4 sg:[&>svg]:text-muted"
                data-tool="staffDetail"
                data-value={entry.id}
                hidden={!entry.visible}
              >
                <b className="sg:font-label sg:leading-snug">{entry.label}</b>
                <span className="staff-state sg:inline-flex sg:w-fit sg:items-center sg:gap-1.5 sg:justify-self-end sg:whitespace-nowrap sg:rounded-full sg:bg-paper sg:px-2.5 sg:py-1 sg:text-[14px] sg:font-label sg:text-muted sg:data-[state=대기]:text-ink sg:data-[state=상담_중]:bg-peach sg:data-[state=상담_중]:text-accent sg:min-[760px]:[grid-area:1/3] sg:min-[760px]:justify-self-center" data-state={entry.status}>
                  {entry.status}
                </span>
                <small className="sg:col-span-2 sg:flex sg:flex-wrap sg:items-center sg:gap-x-3 sg:text-[14px] sg:leading-snug sg:text-muted sg:tabular-nums sg:min-[760px]:[grid-area:1/2]">
                  <span>{entry.receipt}</span>
                  <span className="staff-row-message sg:empty:hidden sg:[&:not(:empty)+time]:hidden" aria-live="polite" />
                  <time dateTime={entry.isoTime}>{entry.time}</time>
                </small>
                <ActionIcon name="next" />
              </button>
            ))}
          </div>
          <p className="sg:rounded-control sg:bg-paper sg:px-3 sg:py-7 sg:text-center" id="staffNoMatches" role="status" hidden={hasMatches}>
            일치하는 신청이 없어요.
          </p>
        </>
      ) : (
        <p className="staff-empty sg:rounded-control sg:bg-paper sg:px-3 sg:py-7 sg:text-center">아직 접수된 신청이 없어요.</p>
      )}
    </>
  );
}
