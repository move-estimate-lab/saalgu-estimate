import type { TextareaHTMLAttributes } from 'react';
import { fieldControl, fieldLabel } from './field-style';

type Props = Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'children'> & {
  label: string;
  labelMode?: 'visible' | 'optional' | 'panel';
  submitOnEnter?: boolean;
};
export function NoteField({
  label,
  labelMode = 'visible',
  submitOnEnter = false,
  rows = 2,
  className = '',
  ...input
}: Props) {
  const optional = labelMode === 'optional';
  return (
    <label
      className={[
        'note-field sg:[@media(max-height:540px)]:gap-1',
        fieldLabel,
        optional &&
          'sg:[@media(max-height:540px)]:grid-cols-[auto_minmax(0,1fr)] sg:[@media(max-height:540px)]:items-center sg:[@media(max-height:540px)]:gap-x-2 sg:[@media(max-height:540px)]:text-note',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className={labelMode === 'panel' ? 'sg:sr-only' : undefined}>
        {label}
        {optional && (
          <span className="sg:ml-1 sg:text-note sg:font-normal sg:text-muted sg:[@media(max-height:540px)]:ml-0 sg:[@media(max-height:540px)]:block sg:[@media(max-height:540px)]:text-[13px]">
            (선택)
          </span>
        )}
      </span>
      <textarea
        aria-label={label}
        rows={rows}
        enterKeyHint={submitOnEnter ? 'done' : 'enter'}
        onKeyDown={
          submitOnEnter
            ? (event) => {
                const { form } = event.currentTarget;
                if (!form || event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
                event.preventDefault();
                if (!event.repeat) form.requestSubmit();
              }
            : undefined
        }
        {...input}
        className={[
          'note-input',
          fieldControl,
          'sg:resize-none sg:overflow-y-auto sg:break-keep sg:wrap-anywhere',
          rows > 1 && 'sg:min-h-20 sg:[@media(max-height:540px)]:leading-snug!',
          rows > 1 &&
            (optional
              ? 'sg:[@media(max-height:540px)]:min-h-[54px] sg:[@media(max-height:540px)]:py-1!'
              : 'sg:[@media(max-height:540px)]:min-h-[60px] sg:[@media(max-height:540px)]:py-1.5!'),
          labelMode === 'panel' && 'sg:[[data-short-viewport]_&]:max-h-20',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
      />
    </label>
  );
}
