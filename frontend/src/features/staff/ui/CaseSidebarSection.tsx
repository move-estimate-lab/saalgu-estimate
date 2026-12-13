import type { PropsWithChildren } from 'react';

export function CaseSidebarSection({
  children,
  className = '',
  heading = false,
}: PropsWithChildren<{ className?: string; heading?: boolean }>) {
  return (
    <section
      className={[
        className,
        'sg:m-0 sg:grid sg:gap-3 sg:rounded-2xl sg:border sg:border-divider sg:bg-surface sg:p-4',
        'sg:min-[800px]:rounded-none sg:min-[800px]:border-0 sg:min-[800px]:p-0',
        !heading && 'sg:order-3 sg:min-[800px]:order-none sg:min-[800px]:border-t sg:min-[800px]:pt-4',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {children}
    </section>
  );
}
