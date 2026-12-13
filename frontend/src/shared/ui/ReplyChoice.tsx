import type { ComponentPropsWithoutRef } from 'react';
import { ActionIcon } from './ActionIcon';
import { OptionButton } from './OptionButton';

// One tap submits an answer. Keep it visually distinct from a sent bubble.
export function ReplyChoice({ children, className = '', ...props }: ComponentPropsWithoutRef<'button'>) {
  return (
    <OptionButton
      {...props}
      variant="row"
      className={
        'sg:justify-between sg:min-h-12 sg:font-action sg:leading-snug sg:break-keep sg:[&_svg]:size-4 sg:[&_svg]:text-muted ' +
        className
      }
    >
      <span className="sg:flex sg:min-w-0 sg:items-center sg:gap-2 sg:[overflow-wrap:anywhere]">
        {children}
      </span>
      <ActionIcon name="next" />
    </OptionButton>
  );
}
