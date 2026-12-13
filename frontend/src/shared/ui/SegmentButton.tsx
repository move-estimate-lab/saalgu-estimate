import type { ComponentPropsWithoutRef } from 'react';

export function SegmentButton({
  className = '',
  type = 'button',
  ...props
}: ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      type={type}
      {...props}
      className={
        'sg:min-w-0 sg:flex-1 sg:min-h-touch sg:m-0 sg:border-0 sg:rounded-control sg:px-2 sg:py-1 sg:bg-transparent sg:text-muted sg:text-note sg:font-action sg:aria-pressed:bg-surface sg:aria-pressed:text-accent sg:aria-pressed:shadow-sm sg:aria-selected:bg-surface sg:aria-selected:text-accent ' +
        className
      }
    />
  );
}
