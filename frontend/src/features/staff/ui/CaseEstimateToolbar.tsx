import type { StaffCase } from '../model/active-case';
import { staffEstimateUrl } from '../model/estimate-route';

const versionTab = 'sg:inline-flex sg:min-h-touch sg:items-center sg:justify-center sg:whitespace-nowrap sg:border-b-2 sg:border-transparent sg:px-3 sg:text-note sg:font-label sg:text-muted sg:no-underline sg:aria-[current=page]:border-action sg:aria-[current=page]:text-accent';

export function CaseEstimateToolbar({ record }: { record: StaffCase }) {
  return (
    <div className="case-estimate-toolbar sg:sticky sg:top-0 sg:z-3 sg:order-1 sg:flex sg:min-h-12 sg:items-center sg:justify-between sg:gap-2 sg:bg-(--canvas) sg:py-1 sg:min-[800px]:order-none">
      {record.revision ? (
        <nav className="case-versions sg:flex sg:items-center sg:gap-0.5 sg:border-b sg:border-divider sg:p-0" aria-label="견적서 선택">
          <a className={versionTab}
            href={staffEstimateUrl(record.owner.id, 'before')}
            aria-current={record.viewVersion === 'before' ? 'page' : undefined}
          >
            상담 전
          </a>
          <a className={versionTab}
            href={staffEstimateUrl(record.owner.id)}
            aria-current={record.viewVersion === 'after' ? 'page' : undefined}
          >
            상담 후
          </a>
        </nav>
      ) : (
        <h1 className="sg:m-0 sg:text-[clamp(20px,2vw,24px)] sg:font-label sg:leading-snug">이사 견적서</h1>
      )}
    </div>
  );
}
