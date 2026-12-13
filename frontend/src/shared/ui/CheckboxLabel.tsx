import type { PropsWithChildren } from 'react';

export function CheckboxLabel({ className = '', children }: PropsWithChildren<{ className?: string }>) {
  return (
    <label
      className={
        'sg:m-0 sg:flex sg:min-h-touch sg:cursor-pointer sg:items-start sg:gap-2.5 sg:py-[11px] sg:text-note sg:font-label sg:leading-[22px] sg:break-keep ' +
        className
      }
    >
      {children}
    </label>
  );
}
