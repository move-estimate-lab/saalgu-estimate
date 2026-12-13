import type { PropsWithChildren } from 'react';
import { PostalLookupHost } from '../../features/address/ui/PostalDialog';
import { CallEntry } from '../../features/consultation/ui/CallEntry';
import { StaffMasthead } from '../../features/shell/ui/StaffMasthead';
import { serviceFooter } from '../../features/shell/ui/CompanyFooter';
import { stage, stageBefore } from '../../features/navigation/model/stages';
import type { EstimatePageModel } from './estimate-page-model';
import { LiveRegion } from '../../shared/ui/LiveRegion';
import { BrandHeader } from '../../shared/ui/BrandHeader';
import { Button } from '../../shared/ui/Button';

export function EstimateHeader({ page }: { page: EstimatePageModel }) {
  if (page.caseUrl) return <StaffMasthead listUrl={page.caseUrl} />;
  return (
    <BrandHeader
      className={[
        'sg:lg:px-8 sg:lg:min-h-[68px]',
        page.contacting ? 'sg:[@media(max-height:450px)]:min-h-touch! sg:[@media(max-height:450px)]:py-0!' : '',
      ].join(' ')}
    >
      <BrandHeader.Identity>
        {page.back && (
          <Button
            type="button"
            variant="text"
            size="icon"
            shape="round"
            data-act="back"
            className="back link"
            aria-label="뒤로 가기"
          >
            <svg className="cost-icon sg:size-5" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m15 5-7 7 7 7" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </Button>
        )}
        <BrandHeader.Logo logo={page.logo} />
      </BrandHeader.Identity>
      {page.editing ? (
        <Button type="button" variant="text" data-act="cancelEdit">
          수정 취소
        </Button>
      ) : page.callbackReview || page.step === stage.receipt ? (
        <small className="sg:text-note sg:text-muted">
          {page.callbackReview ? '전화 상담 요청' : '신청 내역'}
        </small>
      ) : (
        <BrandHeader.Actions>
          {page.contacting ? (
            <Button
              type="button"
              variant="text"
              className="link sg:whitespace-nowrap"
              aria-label="연락처 입력"
              data-act="contactSection"
            >
              <span className="sg:max-[359px]:hidden">연락처 입력</span>
              <span className="sg:min-[359px]:hidden">연락처</span>
            </Button>
          ) : (
            <Button
              type="button"
              variant="text"
              className="link sg:whitespace-nowrap"
              data-act="call"
              aria-haspopup="dialog"
            >
              나중에 전화받기
            </Button>
          )}
          <CallEntry />
          <Button
            type="button"
            variant="text"
            size="icon"
            shape="round"
            className="more-trigger"
            data-tool="more"
            data-value=""
            aria-label="더보기"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
              {[5, 12, 19].map((x) => (
                <circle key={x} cx={x} cy="12" r="2" />
              ))}
            </svg>
          </Button>
        </BrandHeader.Actions>
      )}
    </BrandHeader>
  );
}

const pageLayout =
  'sg:@container/form-page sg:min-w-0 sg:flex-1 sg:px-4 sg:pt-5 sg:[@media(max-height:540px)]:pt-2 sg:has-[>.contact-sheet]:pt-2 sg:lg:has-[>.contact-sheet]:pt-4 sg:[@media(max-height:450px)]:has-[>.contact-sheet]:pt-0! sg:has-[>em[data-progress-only]+.review-sheet]:pt-0 sg:pb-8 sg:has-[.storage-estimate_.rough-period[hidden]]:min-h-[var(--storage-reading-height,auto)] sg:data-[step=0]:bg-surface sg:data-[step=0]:px-5';
// A short, editable first answer fits beside the caption. The longer history takes its own row.
const compactAnswer = [
  'sg:has-[>.answer-turn>[data-answer=edit0]:only-child]:grid',
  'sg:has-[>.answer-turn>[data-answer=edit0]:only-child]:content-start',
  'sg:has-[>.answer-turn>[data-answer=edit0]:only-child]:grid-cols-[minmax(0,1fr)_fit-content(54%)]',
  'sg:gap-x-2 sg:[&>*]:col-span-full',
  'sg:[&>em:has(+.answer-turn>[data-answer=edit0]:only-child)]:[grid-area:1/1] sg:[&>em]:self-center',
  'sg:[&>.answer-turn:has(>[data-answer=edit0]:only-child)]:[grid-area:1/2]',
  'sg:[&>.answer-turn:has(>[data-answer=edit0]:only-child)]:-mt-2 sg:[&>.answer-turn:has(>[data-answer=edit0]:only-child)]:mb-3',
].join(' ');

const chatLayout =
  'sg:grid sg:flex-1 sg:min-w-0 sg:grid-cols-[minmax(0,1fr)] sg:content-start sg:px-4 sg:pb-4 sg:[overflow-anchor:none]';

// Keep a single dock, including its portal targets. Only the containing layout
// changes at the desktop breakpoint, so resizing cannot remount the question.
function EstimateWorkspace({ children }: PropsWithChildren) {
  return (
    <div
      data-estimate-layout=""
      className="sg:flex sg:min-w-0 sg:flex-1 sg:flex-col sg:lg:grid sg:lg:grid-cols-[minmax(0,1fr)_minmax(21rem,36%)] sg:lg:gap-6 sg:lg:px-5"
    >
      <div className="sg:contents sg:lg:flex sg:min-w-0 sg:flex-col">{children}</div>
      <div data-price-area="" className="sg:contents sg:lg:block sg:min-w-0 sg:py-4">
        <div className="sg:contents sg:lg:sticky sg:lg:top-[calc(var(--top-bar,58px)+20px)] sg:lg:flex sg:lg:max-h-[calc(100dvh-var(--top-bar,58px)-40px)] sg:lg:flex-col sg:lg:overflow-clip sg:lg:rounded-[20px] sg:lg:bg-surface sg:lg:shadow-sm">
          <LiveRegion>
            <aside
              id="estimateSummary"
              aria-label="견적 요약"
              className="sg:hidden sg:lg:block sg:min-h-0 sg:overflow-auto sg:[scrollbar-width:thin]"
            />
          </LiveRegion>
          <LiveRegion>
            <div id="estimateDock" className="sg:contents" />
          </LiveRegion>
        </div>
      </div>
    </div>
  );
}

export function EstimatePage({ page }: { page: EstimatePageModel }) {
  const body = (
    <>
      <main
        data-step={page.step}
        className={
          page.caseUrl
            ? 'sg:block sg:w-full sg:max-w-none sg:p-[clamp(12px,2.5vw,32px)]'
            : page.surface === 'chat' ? chatLayout : pageLayout + ' ' + compactAnswer
        }
      >
        {page.content}
      </main>
      {!page.caseUrl && serviceFooter()}
    </>
  );
  return (
    <>
      <EstimateHeader page={page} />
      {!page.caseUrl && !page.callbackReview && stageBefore(page.step, stage.receipt) && (
        <LiveRegion>
          <nav
            className="question-progress sg:pointer-events-none sg:sticky sg:top-[var(--top-bar,58px)] sg:z-[3] sg:flex sg:h-1 sg:shrink-0"
            aria-hidden="true"
          />
        </LiveRegion>
      )}
      {page.caseUrl ? body : <EstimateWorkspace>{body}</EstimateWorkspace>}
      {!page.caseUrl && <PostalLookupHost />}
    </>
  );
}
