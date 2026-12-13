import { Button } from '../../../shared/ui/Button';

export function StaffListHeading({ count }: { count?: number }) {
  return (
    <div className="staff-toolbar sg:flex sg:items-center sg:justify-between sg:gap-3">
      <h1 className="sg:m-0 sg:text-[25px] sg:font-label sg:leading-snug">
        상담 신청{' '}
        {count !== undefined && (
          <span className="staff-count sg:inline-block sg:align-middle sg:rounded-full sg:bg-peach sg:px-2.5 sg:py-1 sg:text-note sg:font-label sg:text-accent">
            {count}건
          </span>
        )}
      </h1>
      <Button type="button" variant="secondary" size="compact" data-tool="logout">
        잠그기
      </Button>
    </div>
  );
}
