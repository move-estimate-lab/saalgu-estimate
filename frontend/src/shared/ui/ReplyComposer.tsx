import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { ActionIcon } from './ActionIcon';
import { Button } from './Button';

function ReplyComposer({ children }: { children: ReactNode }) {
  return (
    <form
      data-reply-composer=""
      className="sg:flex sg:min-w-0 sg:items-center sg:gap-1 sg:rounded-[calc(var(--touch-target)/2+var(--space-1)+1px)] sg:border sg:border-field sg:bg-surface sg:p-1 sg:focus-within:border-focus sg:focus-within:ring-2 sg:focus-within:ring-focus/15"
      onSubmit={(event) => event.preventDefault()}
    >
      {children}
    </form>
  );
}

function Input(props: ComponentPropsWithoutRef<'input'>) {
  return (
    <input
      type="text"
      autoComplete="off"
      enterKeyHint="send"
      className="sg:min-w-0 sg:flex-1 sg:border-0 sg:bg-transparent sg:px-3 sg:py-2 sg:text-base sg:text-ink sg:outline-none"
      {...props}
    />
  );
}

// Long replies can wrap within the send button's footprint. Enter still sends a single answer.
function WrappedInput({
  onValueChange,
  allowLineBreaks = false,
  ...props
}: Pick<ComponentPropsWithoutRef<'textarea'>, 'id' | 'aria-label' | 'placeholder' | 'value' | 'maxLength'> & {
  onValueChange: (text: string) => void;
  allowLineBreaks?: boolean;
}) {
  return (
    <label className="sg:flex sg:h-[2.75rem] sg:min-w-0 sg:flex-1 sg:cursor-text sg:items-center sg:pl-3 sg:pr-1">
      <textarea
        rows={2}
        autoComplete="off"
        enterKeyHint="send"
        spellCheck={false}
        className="sg:field-sizing-content sg:max-h-[2.75rem] sg:min-w-0 sg:w-full sg:resize-none sg:border-0 sg:bg-transparent sg:p-0 sg:text-base sg:leading-[1.375] sg:break-keep sg:[overflow-wrap:anywhere] sg:text-ink sg:outline-none"
        {...props}
        onChange={(event) => {
          const next = event.currentTarget.value;
          onValueChange(allowLineBreaks ? next : next.replace(/[\r\n]+/g, ' '));
        }}
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || event.nativeEvent.isComposing || (allowLineBreaks && event.shiftKey)) return;
          event.preventDefault();
          if (!event.repeat)
            event.currentTarget.form?.querySelector<HTMLButtonElement>('button[type=submit]')?.click();
        }}
      />
    </label>
  );
}

type SendProps = { command: string; label: string; disabled?: boolean; children?: ReactNode };

function Send({ command, label, disabled, children }: SendProps) {
  return (
    <Button
      type="submit"
      variant="primary"
      shape="round"
      size={children ? 'compact' : 'icon'}
      aria-label={children ? undefined : label + ' 보내기'}
      data-act={command}
      disabled={disabled}
      className="sg:shrink-0 sg:disabled:bg-paper! sg:disabled:text-muted!"
    >
      {children || (
        <svg
          aria-hidden="true"
          className="sg:size-5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 19V5m-7 7 7-7 7 7" />
        </svg>
      )}
    </Button>
  );
}

function Clear({ label, onClear }: { label: string; onClear(): void }) {
  return (
    <Button
      type="button"
      variant="text"
      shape="round"
      size="icon"
      aria-label={label + ' 지우기'}
      className="sg:shrink-0 sg:text-muted sg:[&_svg]:size-3.5"
      onClick={(event) => {
        const field = event.currentTarget.form?.querySelector<HTMLElement>('input, textarea');
        onClear();
        field?.focus({ preventScroll: true });
      }}
    >
      <span className="sg:grid sg:size-5 sg:place-items-center sg:rounded-full sg:bg-paper">
        <ActionIcon name="close" />
      </span>
    </Button>
  );
}

ReplyComposer.Input = Input;
ReplyComposer.WrappedInput = WrappedInput;
ReplyComposer.Clear = Clear;
ReplyComposer.Send = Send;
export { ReplyComposer };
