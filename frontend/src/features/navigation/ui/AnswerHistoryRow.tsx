import type { AriaAttributes, PropsWithChildren } from 'react';
import { Button } from '../../../shared/ui/Button';

type Props = PropsWithChildren<{
  label: string;
  command: string;
  value?: string;
  actionLabel?: string;
}> &
  Pick<AriaAttributes, 'aria-controls' | 'aria-expanded'>;

export function AnswerHistoryRow({
  label,
  command,
  children,
  value,
  actionLabel = '수정',
  ...disclosure
}: Props) {
  return (
    <Button
      type="button"
      variant="text"
      data-act={command}
      data-value={value}
      {...disclosure}
      className={
        'group sg:grid sg:w-full sg:items-center sg:gap-x-2 sg:rounded-none sg:text-start ' +
        (children == null
          ? 'sg:grid-cols-[minmax(0,1fr)_auto]'
          : 'sg:grid-cols-[5em_minmax(0,1fr)_auto]')
      }
    >
      <span className="sg:text-[14px]">{label}</span>
      {children != null && (
        <span className="sg:min-w-0 sg:break-keep sg:text-note sg:text-ink sg:font-label sg:[overflow-wrap:anywhere]">
          {children}
        </span>
      )}
      <small className="sg:text-[14px] sg:font-label sg:text-accent">{actionLabel}</small>
    </Button>
  );
}
