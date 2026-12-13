import type { ComponentPropsWithoutRef } from 'react';

export function ChoiceButton({
  className = '',
  tile,
  ...props
}: ComponentPropsWithoutRef<'button'> & { tile?: boolean }) {
  const layout = tile
    ? 'sg:justify-center sg:bg-paper sg:tabular-nums'
    : 'sg:justify-between sg:bg-surface';
  return (
    <button
      {...props}
      type="button"
      className={
        className +
        ' ' +
        layout +
        ' sg:flex sg:w-full sg:min-h-[46px] sg:h-auto sg:items-center sg:gap-3 sg:my-0 sg:rounded-[10px] sg:border-0 sg:px-3 sg:py-[10px] sg:text-start sg:[font:inherit] sg:leading-[1.45] sg:text-ink sg:[overflow-wrap:anywhere] sg:aria-[current=true]:bg-peach sg:aria-[current=true]:text-accent sg:aria-[current=true]:font-[600]'
      }
    />
  );
}
