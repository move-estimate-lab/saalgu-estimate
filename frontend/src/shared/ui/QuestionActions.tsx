import type { ReactNode } from 'react';

export function QuestionActions({ label, children, className = '' }: {
  label: string;
  children: ReactNode;
  className?: string;
}) {
  return <div role="group" aria-label={label}
    className={'sg:grid sg:min-w-0 sg:grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] sg:items-stretch sg:gap-2 ' + className}>
    {children}
  </div>;
}
