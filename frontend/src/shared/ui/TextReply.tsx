import { useState, type ReactNode } from 'react';
import { Button } from './Button';
import { ReplyComposer } from './ReplyComposer';

type Props = {
  id: string;
  label: string;
  placeholder: string;
  initialValue: string;
  maxLength: number;
  command: string;
  onDraft?: (value: string) => void;
  allowEmpty?: boolean;
  multiline?: boolean;
  emptyAction?: string;
  attributes?: Record<`data-${string}`, string>;
  submitLabel?: string;
  /** Alternative answers available only before a reply has been entered. */
  children?: ReactNode;
};

export function TextReply({
  id,
  label,
  placeholder,
  initialValue,
  maxLength,
  command,
  allowEmpty,
  multiline,
  onDraft,
  emptyAction,
  attributes,
  submitLabel,
  children,
}: Props) {
  const [value, setValue] = useState(initialValue);
  function update(text: string) {
    setValue(text);
    onDraft?.(text);
  }
  const field = { ...attributes, id, value, maxLength, 'aria-label': label, placeholder };
  const composer = (
    <ReplyComposer>
      {multiline ? (
        <ReplyComposer.WrappedInput {...field} allowLineBreaks onValueChange={update} />
      ) : (
        <ReplyComposer.Input {...field} onChange={(event) => update(event.currentTarget.value)} />
      )}
      {children && value.trim() && <ReplyComposer.Clear label={label} onClear={() => update('')} />}
      {emptyAction && !value.trim() ? (
        <Button
          type="submit"
          variant="secondary"
          size="compact"
          shape="round"
          data-act={command}
          className="sg:shrink-0"
        >
          {emptyAction}
        </Button>
      ) : (
        <ReplyComposer.Send command={command} label={label} disabled={!allowEmpty && !value.trim()}>
          {submitLabel}
        </ReplyComposer.Send>
      )}
    </ReplyComposer>
  );
  if (!children) return composer;
  // Preserve the second row while typing. Above a short keyboard, share one
  // row so clearing the draft exposes the alternative without any scrolling.
  return (
    <div className="sg:grid sg:min-w-0 sg:gap-3 sg:[[data-short-viewport]_&]:flex sg:[[data-short-viewport]_&]:items-center sg:[[data-short-viewport]_&]:gap-2 sg:[&>form]:flex-1 sg:[[data-short-viewport]_&]:[&>form_button:disabled]:hidden">
      {composer}
      <div className="sg:grid sg:min-h-12 sg:[[data-short-viewport]_&]:empty:hidden sg:[[data-short-viewport]_&]:[&>button]:rounded-full sg:[[data-short-viewport]_&]:[&>button]:px-3 sg:[[data-short-viewport]_&]:[&>button]:text-note sg:[[data-short-viewport]_&]:[&_svg]:hidden">
        {!value.trim() && children}
      </div>
    </div>
  );
}
