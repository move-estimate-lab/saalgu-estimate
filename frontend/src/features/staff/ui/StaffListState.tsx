import { Button } from '../../../shared/ui/Button';
import { StaffListHeading } from './StaffListHeading';

export function StaffListState({ failed = false }) {
  return (
    <>
      <StaffListHeading />
      {failed ? (
        <>
          <p role="alert">목록을 불러오지 못했어요.</p>
          <Button type="button" variant="link" data-tool="staffList">다시 불러오기</Button>
        </>
      ) : (
        <>
          <p role="status" className="sg:sr-only">신청 목록 로딩 중</p>
          <div className="staff-placeholder" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <span key={row} className="sg:grid sg:gap-3 sg:border-b sg:border-divider sg:py-5">
                <i className="sg:h-3.5 sg:w-2/5 sg:rounded-md sg:bg-paper" />
                <i className="sg:h-3 sg:w-3/4 sg:rounded-md sg:bg-paper" />
              </span>
            ))}
          </div>
        </>
      )}
    </>
  );
}
