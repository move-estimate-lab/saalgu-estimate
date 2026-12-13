import { buttonStyles } from './button-styles';
import { Button } from './Button';
import type { SelectPresentation } from './contracts';
import React from 'react';

export function ActionButton({
  command,
  className = 'link',
  label,
  children,
  popup,
}: {
  command: string;
  className?: string;
  label?: string;
  children: React.ReactNode;
  popup?: React.AriaAttributes['aria-haspopup'];
}) {
  return (
    <Button
      variant="text"
      type="button"
      data-act={command}
      className={className}
      aria-label={label}
      aria-haspopup={popup}
    >
      {children}
    </Button>
  );
}

export function SelectFace({ field, onOpen }: { field: SelectPresentation; onOpen: () => void }) {
  const item = field.variant === 'item';
  const add = field.variant === 'add';
  const layout =
    add
      ? buttonStyles({ variant: 'accent', size: 'compact' })
      : item
        ? 'sg:@container sg:min-h-touch sg:gap-[2px] sg:border-0 sg:bg-transparent sg:p-0'
        : 'sg:min-h-[46px] sg:rounded-control sg:border sg:border-solid sg:border-field sg:bg-surface sg:px-3 sg:py-2';
  return (
    <button
      className={
        'sg:flex sg:box-border sg:w-full sg:flex-col sg:justify-center sg:m-0 sg:font-[inherit] sg:cursor-pointer sg:text-start sg:focus-visible:outline-2 sg:focus-visible:outline-focus sg:aria-invalid:border-error sg:disabled:opacity-55 ' +
        (add ? '' : 'sg:text-[length:inherit] sg:text-ink ') + layout
      }
      part="trigger"
      type="button"
      aria-haspopup="dialog"
      aria-expanded="false"
      aria-label={field.label}
      aria-invalid={field.invalid}
      disabled={field.disabled}
      data-empty={field.empty ? '' : undefined}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onOpen();
      }}
      onKeyDown={(event) => {
        if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
          event.preventDefault();
          onOpen();
        }
      }}
    >
      <strong className="sg:text-base sg:font-semibold" hidden={!field.title}>
        {field.title}
      </strong>
      <span
        className={
          'line sg:flex sg:w-full sg:min-w-0 sg:items-center sg:gap-2 ' +
          (item ? 'sg:@max-[7rem]:gap-1 sg:text-[13px] sg:text-muted' : add ? 'sg:justify-center sg:whitespace-nowrap' : 'sg:justify-between')
        }
      >
        {add && <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M2.5 8h11M8 2.5v11" /></svg>}
        <span className="value sg:min-w-0 sg:[overflow-wrap:anywhere]">{field.value}</span>
        <span
          hidden={add}
          aria-hidden="true"
          className={
            'sg:size-[6px] sg:shrink-0 sg:border-solid sg:border-accent sg:border-[0_1.5px_1.5px_0] ' +
            (item ? 'sg:-rotate-45' : 'sg:rotate-45')
          }
        />
      </span>
    </button>
  );
}
