import { dialogTrigger } from '../../../shared/panels/dialog-trigger';
import type { ReactNode } from 'react';

type Props = {
  label: ReactNode;
  children: ReactNode;
  stop?: boolean;
  layout?: 'value' | 'list';
  action?: string;
  tool?: string;
  editLabel?: string;
  onEdit?: () => void;
};

export function EstimateRowChevron() {
  return (
    <i
      aria-hidden="true"
      className="sg:mt-[8px] sg:me-1 sg:size-[7px] sg:justify-self-end sg:rotate-45 sg:border-solid sg:border-r sg:border-t sg:border-muted"
    />
  );
}

export function EstimateRow({ label, children, stop, action, tool, editLabel = '수정', onEdit, layout = 'value' }: Props) {
  const editable = Boolean(action || tool || onEdit);
  const row = [
    'summary-row sg:grid sg:m-0 sg:w-full sg:min-w-0 sg:content-center sg:items-start sg:gap-x-2 sg:border-0 sg:rounded-none sg:focus-visible:rounded-control sg:bg-transparent sg:px-0 sg:text-start sg:text-ink sg:leading-[1.5]',
    editable
      ? 'sg:min-h-touch sg:grid-cols-[var(--estimate-label)_minmax(0,1fr)_12px] sg:py-1.5'
      : 'sg:grid-cols-[var(--estimate-label)_minmax(0,1fr)] sg:py-1',
    stop ? 'review-stop-row' : 'sg:py-2 sg:ps-5',
    stop ? 'sg:@max-[15.5rem]/estimate:[--estimate-label:3.25rem]' : layout !== 'list'
      ? 'sg:@max-[15.5rem]/estimate:grid-cols-[minmax(0,1fr)_12px] sg:@max-[15.5rem]/estimate:gap-y-1 sg:@max-[15.5rem]/estimate:[&>span]:col-span-full sg:@max-[15.5rem]/estimate:[&>span]:row-start-2 sg:@max-[15.5rem]/estimate:[&>i]:col-start-2 sg:@max-[15.5rem]/estimate:[&>i]:row-start-1'
      : '',
    layout === 'list' ? 'sg:gap-y-2 sg:[@media(max-height:540px)]:gap-y-1 sg:[&>i]:col-start-3 sg:[&>i]:row-start-1' : '',
  ].join(' ');
  const body = (
    <>
      <b className="sg:relative sg:block sg:min-w-0 sg:break-keep sg:[overflow-wrap:anywhere] sg:font-label sg:text-muted sg:text-[.94em] sg:leading-6 sg:[&_svg]:absolute sg:[&_svg]:top-1 sg:[&_svg]:-start-5 sg:[&_svg]:size-4">
        {label}
      </b>
      <span
        className={
          layout === 'list' ? 'sg:contents' : 'sg:min-w-0 sg:break-keep sg:leading-6 sg:[overflow-wrap:anywhere] ' +
          (stop ? 'sg:text-[color:var(--answer)] sg:font-[480]' : 'sg:font-label')
        }
      >
        {children}
      </span>
    </>
  );
  if (!editable) return <div className={row}>{body}</div>;
  return (
    <button
      type="button"
      data-act={action}
      data-tool={tool}
      onClick={onEdit && dialogTrigger(onEdit)}
      aria-label={onEdit ? editLabel : undefined}
      aria-description={onEdit && typeof children === 'string' ? children : undefined}
      aria-haspopup={onEdit ? 'dialog' : undefined}
      className={row}
    >
      {body}
      {!onEdit && <small className="sg:sr-only">{editLabel}</small>}
      <EstimateRowChevron />
    </button>
  );
}
