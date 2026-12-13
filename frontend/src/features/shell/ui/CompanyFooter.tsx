import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import type { PropsWithChildren } from 'react';

export function CompanyFooter({ children }: PropsWithChildren) {
  return (
    <footer className="company sg:[overflow-anchor:none] sg:static sg:mt-auto sg:block sg:border-0 sg:bg-transparent sg:px-4 sg:pt-4 sg:pb-[max(20px,env(safe-area-inset-bottom))] sg:text-center sg:text-note sg:text-muted">
      {children}
    </footer>
  );
}

export function serviceFooter() {
  return <CompanyFooter>{companyDetails()}</CompanyFooter>;
}

export function companyDetails() {
  return (
    <details className="sg:group/company sg:m-0">
      <DisclosureSummary variant="muted" className="sg:mx-auto sg:w-max sg:justify-center">
        시제품 안내
      </DisclosureSummary>
      <p className="sg:m-0 sg:text-note sg:leading-normal">
        살구 이사 견적 신청 과제용 시제품입니다.
        <br />
        실제 상담이나 예약으로 접수되지 않습니다.
      </p>
    </details>
  );
}
