import { cardSurface } from '../../../shared/ui/surface-style';
import type { PropsWithChildren } from 'react';

const compactFields = [
  'sg:[@media(max-height:450px)]:[&>label>input]:min-h-touch!',
  'sg:[@media(max-height:540px)]:[&>.contact-head]:mb-0',
  'sg:[@media(max-height:540px)]:[&>label:has([data-person])]:leading-snug',
  'sg:[@media(max-height:540px)]:[&>label:has([data-person])>span:first-child]:mb-1!',
  'sg:[@media(max-height:540px)]:[&>p]:text-[13px] sg:[@media(max-height:540px)]:[&>p]:leading-[18px]',
  'sg:[@media(max-height:620px)]:[&_.contact-time]:grid-cols-[auto_minmax(0,1fr)]',
  'sg:[@media(max-height:620px)]:[&_.contact-time]:items-center',
  'sg:[@media(max-height:620px)]:[&_.contact-time_small]:block',
  'sg:[@media(max-height:620px)]:[&_.contact-time_input]:px-2!',
].join(' ');

type ContactLayoutProps = PropsWithChildren<{ variant?: 'sheet' | 'fields'; className?: string }>;

export function ContactLayout({ variant = 'fields', className = '', children }: ContactLayoutProps) {
  if (variant === 'sheet') {
    return (
      <section
        className={[
          cardSurface,
          'contact-sheet sg:grid sg:min-w-0 sg:gap-2',
          'sg:[@media(max-height:540px)]:gap-y-0! sg:[@media(max-height:540px)]:pt-0! sg:[@media(max-height:540px)]:[&_.required]:mt-0 sg:[@media(max-height:540px)]:[&>.optional-contact]:mb-1',
          'sg:[@media(max-height:540px)]:[&_.required-head+[data-feedback-slot]]:mt-0!',
          className,
        ].join(' ')}
      >
        {children}
      </section>
    );
  }
  return (
    <div
      data-panel-field-group=""
      className={
        'people sg:m-0 sg:grid sg:items-start sg:min-w-0 sg:grid-cols-[minmax(0,.82fr)_minmax(0,1.38fr)] sg:gap-x-3 sg:gap-y-0 sg:text-note sg:[&>.reuse-contact]:col-span-full sg:[&>p]:text-balance sg:[&>p]:break-keep sg:[&>p]:leading-5 sg:[&>p]:mb-1 ' +
        compactFields + ' ' + className
      }
    >
      {children}
    </div>
  );
}
