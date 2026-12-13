import { useId, useRef, useState } from 'react';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import type { ShareChoice } from '../adapter/share-estimates';

export function ShareEstimatePicker({
  choices,
  selected,
  onSelect,
}: {
  choices: ShareChoice[];
  selected: ShareChoice;
  onSelect: (choice: ShareChoice) => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const listId = useId();
  return (
    <div className="share-estimate-picker sg:border-b sg:border-solid sg:border-divider sg:pb-2">
      <button
        type="button"
        className="share-estimate-trigger sg:m-0 sg:flex sg:min-h-touch sg:w-full sg:items-center sg:justify-between sg:gap-3 sg:border-0 sg:bg-transparent sg:px-0 sg:py-2 sg:text-start sg:text-ink sg:[&_strong]:block sg:[&_small]:block sg:[&_small]:text-muted sg:[&_small]:text-[14px] sg:[&_svg]:size-4 sg:[&_svg]:rotate-90 sg:aria-expanded:[&_svg]:-rotate-90"
        ref={trigger}
        aria-expanded={open}
        aria-label={'공유할 견적 변경 · ' + selected.title}
        aria-controls={open ? listId : undefined}
        onClick={() => setOpen(!open)}
      >
        <span>
          <small>{selected.source}</small>
          <strong>{selected.title}</strong>
        </span>
        <span className="share-estimate-change sg:flex sg:shrink-0 sg:items-center sg:gap-1 sg:text-note sg:text-accent">
          변경 <ActionIcon name="next" />
        </span>
      </button>
      {open && (
        <div
          id={listId}
          className="share-estimate-options sg:grid sg:gap-1 sg:py-1"
          role="group"
          aria-label="공유할 견적 선택"
        >
          {choices.map((choice) => (
            <button
              className="sg:flex sg:min-h-touch sg:w-full sg:items-center sg:justify-between sg:gap-3 sg:rounded-control sg:border-0 sg:bg-transparent sg:p-3 sg:text-start sg:aria-pressed:bg-peach sg:[&_strong]:block sg:[&_small]:block sg:[&_small]:text-[14px] sg:[&_small]:text-muted sg:[&_svg]:size-5 sg:[&_svg]:text-accent"
              key={choice.id}
              type="button"
              aria-pressed={choice.id === selected.id}
              onClick={() => {
                onSelect(choice);
                setOpen(false);
                trigger.current?.focus({ preventScroll: true });
              }}
            >
              <span>
                <strong>{choice.title}</strong>
                {choice.route && <small>{choice.route}</small>}
                <small>
                  {choice.source} ·{' '}
                  <span className="share-estimate-amount sg:whitespace-nowrap sg:tabular-nums">
                    {choice.amount}
                  </span>
                </small>
              </span>
              {choice.id === selected.id && <ActionIcon name="check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
