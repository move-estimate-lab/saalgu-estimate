import type { ComponentPropsWithoutRef } from 'react';

type SummaryProps = ComponentPropsWithoutRef<'summary'> & { variant?: 'default' | 'muted' | 'inline' };

const tones = {
  default: 'sg:text-ink sg:font-label',
  muted: 'sg:text-muted sg:font-action',
  inline: 'sg:text-accent sg:text-[14px] sg:font-action',
};

export function DisclosureSummary({
  variant = 'default',
  className = '',
  children,
  ...props
}: SummaryProps) {
  return (
    <summary
      {...props}
      className={[
        'sg:flex sg:min-h-touch sg:items-center sg:gap-2 sg:m-0 sg:cursor-pointer sg:list-none sg:focus-visible:rounded-control sg:py-2 sg:[&::-webkit-details-marker]:hidden sg:before:content-none sg:after:content-none',
        tones[variant],
        className,
      ].join(' ')}
    >
      {children}
      {variant !== 'inline' && (
        <span
          aria-hidden="true"
          className="sg:ml-auto sg:mr-1 sg:block sg:size-2 sg:shrink-0 sg:rotate-45 sg:border-solid sg:border-muted sg:border-[0_1.5px_1.5px_0] sg:motion-safe:transition-transform sg:[details[open]>summary>&]:rotate-[225deg]"
        />
      )}
    </summary>
  );
}
