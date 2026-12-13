import type { ComponentPropsWithoutRef, ReactNode } from 'react';

type Props = Omit<ComponentPropsWithoutRef<'input'>, 'type'> & {
  type: 'radio' | 'checkbox';
  variant?: 'card' | 'segment' | 'compact';
  children: ReactNode;
};

// Native grouping, keyboard navigation and form values, with a full-size tap target.
export function ChoiceInput({ children, variant = 'card', ...input }: Props) {
  return (
    <label
      className={
        'sg:relative sg:m-0 sg:flex sg:min-h-touch sg:min-w-0 sg:cursor-pointer sg:items-center sg:justify-center sg:border sg:py-2 sg:text-center sg:text-note sg:leading-snug sg:font-action sg:break-keep sg:has-checked:text-accent sg:has-focus-visible:outline-2 sg:has-focus-visible:outline-offset-2 sg:has-focus-visible:outline-focus sg:forced-colors:has-checked:outline ' +
        (variant === 'segment'
          ? 'sg:rounded-[9px] sg:border-transparent sg:px-0.5 sg:text-muted sg:hover:text-ink sg:has-checked:border-focus sg:has-checked:bg-surface sg:has-checked:shadow-sm'
          : 'sg:rounded-control sg:border-divider sg:bg-surface sg:text-ink sg:has-checked:border-focus sg:has-checked:bg-peach sg:hover:border-focus ' +
            (variant === 'compact' ? 'sg:px-0.5' : 'sg:px-2'))
      }
    >
      <input {...input} className="sg:absolute sg:inset-0 sg:m-0 sg:size-full sg:cursor-pointer sg:opacity-0" />
      {children}
    </label>
  );
}
