import type { ComponentPropsWithoutRef } from 'react';

const layouts = {
  quick: 'sg:inline-flex sg:w-full sg:items-center sg:justify-center sg:gap-1.5 sg:rounded-control sg:px-2 sg:py-3 sg:text-base sg:leading-snug sg:break-keep',
  listRow: 'sg:flex sg:w-full sg:items-center sg:justify-between sg:gap-3 sg:px-4 sg:py-3 sg:text-start sg:text-base sg:leading-normal sg:break-keep sg:hover:bg-paper sg:focus-visible:-outline-offset-2 sg:[&_svg]:size-4 sg:[&_svg]:text-muted',
  reply: 'sg:inline-flex sg:w-fit sg:max-w-full sg:items-center sg:justify-center sg:gap-2 sg:rounded-full sg:px-4 sg:py-2 sg:text-[15px] sg:leading-snug sg:break-keep',
  tile: 'sg:flex sg:flex-col sg:items-center sg:justify-center sg:gap-2 sg:px-3 sg:py-3 sg:text-center',
  gridRow: 'sg:grid sg:w-full sg:items-center sg:text-start',
  row: 'sg:flex sg:items-center sg:gap-3 sg:w-full sg:px-4 sg:py-3 sg:text-start',
  chip: 'sg:inline-flex sg:items-center sg:justify-center sg:gap-1 sg:rounded-full sg:px-3 sg:py-1 sg:text-note',
} as const;

export function OptionButton({
  variant = 'row',
  className = '',
  type = 'button',
  ...props
}: ComponentPropsWithoutRef<'button'> & { variant?: keyof typeof layouts }) {
  return (
    <button
      type={type}
      {...props}
      className={[
        variant === 'listRow' || variant === 'gridRow' ? 'sg:border-0' : 'sg:border sg:border-solid sg:border-divider',
        'sg:min-h-touch sg:min-w-0 sg:bg-surface sg:text-ink sg:font-label sg:enabled:active:bg-peach sg:enabled:hover:border-focus sg:focus-visible:outline-2 sg:focus-visible:outline-focus sg:focus-visible:outline-offset-2 sg:aria-pressed:border-focus sg:aria-pressed:bg-peach sg:aria-pressed:text-accent sg:data-[selected=true]:border-focus sg:data-[selected=true]:bg-peach sg:data-[selected=true]:text-accent sg:disabled:opacity-50',
        (variant === 'tile' || variant === 'row') && 'sg:rounded-control',
        variant === 'reply' && 'sg:border-field sg:font-action sg:hover:bg-peach',
        layouts[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  );
}
