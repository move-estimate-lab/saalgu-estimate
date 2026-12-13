import { cardSurface } from '../../../shared/ui/surface-style';
import type { PropsWithChildren } from 'react';

type ContactLayoutProps = PropsWithChildren<{ variant?: 'sheet' | 'fields'; className?: string }>;

export function ContactLayout({ variant = 'fields', className = '', children }: ContactLayoutProps) {
  if (variant === 'sheet') {
    return (
      <section
        className={[cardSurface, 'contact-sheet sg:grid sg:min-w-0 sg:gap-2', className].join(' ')}
      >
        {children}
      </section>
    );
  }
  return (
    <div
      className={
        'people sg:m-0 sg:grid sg:items-start sg:min-w-0 sg:grid-cols-[minmax(0,.82fr)_minmax(0,1.38fr)] sg:gap-x-3 sg:gap-y-0 sg:text-note sg:[&>.reuse-contact]:col-span-full ' +
        className
      }
    >
      {children}
    </div>
  );
}
