import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { textValue } from '../../../shared/model/text';

type AnswerTurn = {
  label: string;
  description?: string;
  action: string;
  value?: string;
  rows?: React.ReactNode;
  kind?: string;
};

export function AnswerHistory({ rows, kind = '' }: Pick<AnswerTurn, 'rows' | 'kind'>) {
  return (
    <>
      <details
        data-accordion="overlay"
        className={
          kind +
          ' sg:group/history sg:static sg:col-start-1 sg:row-start-1 sg:m-0 sg:grid sg:min-w-0 sg:border-0 sg:p-0 sg:motion-safe:[&::details-content]:[content-visibility:visible]'
        }
      >
        <DisclosureSummary
          variant="muted"
          className="sg:relative sg:z-0 sg:min-h-12 sg:w-max sg:self-center sg:text-note sg:[details[open]>&]:z-6"
        >
          이전 답변
        </DisclosureSummary>
        <div className="answer-history sg:absolute sg:top-[calc(100%+6px)] sg:left-0 sg:z-6 sg:w-[min(calc(100%-16px),360px)] sg:max-h-[var(--history-room,50dvh)] sg:overflow-auto sg:overscroll-contain sg:rounded-[15px] sg:border sg:border-solid sg:border-divider sg:bg-surface sg:shadow-[0_10px_28px_color-mix(in_srgb,var(--ink)_17%,transparent)] sg:invisible sg:pointer-events-none sg:-translate-y-1 sg:opacity-0 sg:group-open/history:visible sg:group-open/history:pointer-events-auto sg:group-open/history:translate-y-0 sg:group-open/history:opacity-100 sg:motion-safe:transition-[opacity,transform,visibility] sg:motion-safe:group-open/history:transition-[opacity,transform] sg:motion-safe:duration-150 sg:motion-reduce:transition-none">
          <div className="answer-history-body sg:px-3.5 sg:py-1">
            <div className="groups sg:grid sg:divide-y sg:divide-solid sg:divide-divider sg:[&>button]:justify-self-stretch sg:[&>button]:text-start">
              {rows}
            </div>
          </div>
        </div>
      </details>
      <button
        type="button"
        tabIndex={-1}
        aria-label="이전 답변 닫기"
        className="history-dismiss sg:fixed sg:inset-0 sg:z-5 sg:m-0 sg:w-full sg:h-full sg:touch-none sg:rounded-none sg:border-0 sg:bg-ink/12 sg:p-0 sg:invisible sg:opacity-0 sg:[details[open]+&]:visible sg:[details[open]+&]:opacity-100 sg:motion-safe:transition-opacity sg:motion-safe:duration-150 sg:motion-reduce:transition-none"
      />
    </>
  );
}

export function answerTurn({
  label,
  description,
  action,
  value,
  rows,
  kind = 'trip-recap',
}: AnswerTurn) {
  return (
    <div
      className={
        'answer-turn sg:relative sg:grid sg:min-h-12 sg:grid-cols-[minmax(0,1fr)] sg:mt-[5px] sg:mb-3.5 sg:[@media(max-height:540px)]:my-1 sg:[overflow-anchor:none]' +
        (!rows && action === 'edit0' ? ' sg:self-center sg:col-start-2 sg:row-start-1 sg:my-0 sg:@max-[16rem]/form-page:col-span-full! sg:@max-[16rem]/form-page:row-start-2!' : '')
      }
    >
      {rows && <AnswerHistory rows={rows} kind={kind} />}
      <button
        type="button"
        data-answer={action}
        data-answer-value={value || undefined}
        aria-label={description ? textValue(description) : undefined}
        className={
          'last-answer sg:relative sg:col-start-1 sg:row-start-1 sg:m-0 sg:ml-auto sg:flex sg:min-w-0 sg:items-center sg:gap-2.5 sg:self-center sg:justify-self-end sg:border-0 sg:text-start sg:break-keep sg:[overflow-wrap:anywhere] sg:bg-peach sg:text-ink sg:font-label sg:leading-[1.42] ' +
          (rows
            ? 'sg:max-w-[calc(100%-5.6em)] sg:min-h-12 sg:rounded-[18px_5px_18px_18px] sg:px-3.5 sg:py-3'
            : 'sg:max-w-full sg:min-h-touch sg:rounded-control sg:px-3 sg:py-2')
        }
      >
        <span className={action === 'search' ? 'sg:min-w-0 sg:truncate' : 'sg:min-w-0 sg:text-pretty'}>
          {textValue(label)}
        </span>
        <small className="sg:flex-none sg:text-note sg:font-label sg:text-accent">수정</small>
      </button>
    </div>
  );
}
