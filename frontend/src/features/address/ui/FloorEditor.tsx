import { ReplyComposer } from '../../../shared/ui/ReplyComposer';
import { SegmentButton } from '../../../shared/ui/SegmentButton';
import { ReplyChoice } from '../../../shared/ui/ReplyChoice';
import { Button } from '../../../shared/ui/Button';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { TextInput } from '../../../shared/ui/TextInput';
import { floorModes } from '../../../entities/address/services/floor-editor';
import { useFloorEditor, type FloorEditorProps } from '../hooks/useFloorEditor';

export function FloorEditor({
  labelMode = 'question',
  ...props
}: FloorEditorProps & { labelMode?: 'question' | 'field' | 'panel' }) {
  const { customer, index } = props;
  const reply = customer && labelMode === 'field';
  const Later = reply ? ReplyChoice : OptionButton;
  const { field, select } = useFloorEditor(props);
  const { entry, error } = field;
  return (
    <section
      data-floor-editor=""
      data-input-context=""
      id={customer ? 'floor' : undefined}
      aria-label="층수 입력"
      className={
        'sg:my-0 sg:grid sg:items-center sg:gap-x-2 sg:gap-y-2 sg:[[data-short-viewport]_&]:gap-y-1 ' +
        (reply
          ? 'sg:grid-cols-[minmax(70px,1fr)_minmax(0,2.15fr)_auto]'
          : 'sg:grid-cols-[minmax(85px,1fr)_minmax(0,2.1fr)]')
      }
    >
      <div
        role="group"
        aria-label="층수 구분"
        className="floor-alternatives floor-choices sg:col-span-full sg:flex sg:gap-1 sg:rounded-control sg:bg-paper sg:p-1 sg:[[data-short-viewport]_&]:p-0.5"
      >
        {floorModes.map(({ kind, label }) => (
          <SegmentButton
            key={kind}
            data-act={customer ? kind : undefined}
            aria-pressed={entry.kind === kind}
            onClick={() => select(kind)}
          >
            {label}
          </SegmentButton>
        ))}
      </div>
      <div className="floor-question sg:flex sg:min-h-12 sg:min-w-0 sg:flex-col sg:justify-center">
        <label
          htmlFor={field.id}
          className="sg:m-0 sg:text-base sg:leading-[1.3] sg:font-label"
        >
          {labelMode === 'question' ? entry.label : entry.fieldLabel}
        </label>
        <span
          data-feedback-slot=""
          className="sg:m-0 sg:min-h-0 sg:break-keep sg:text-[13px] sg:leading-[1.25] sg:text-error sg:empty:hidden"
        >
          {error && (
            <small className="field-issue" id={field.errorId} role="alert">
              {error}
            </small>
          )}
        </span>
      </div>
      <div className="floor-control sg:col-start-2 sg:row-start-2 sg:flex sg:min-w-0 sg:items-center sg:gap-2 sg:self-center">
        <TextInput
          ref={field.bind}
          id={field.id}
          aria-label="층수"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? field.errorId : undefined}
          data-field={customer ? 'f' + index : undefined}
          className="sg:m-0 sg:min-h-12 sg:min-w-0 sg:flex-1 sg:px-1! sg:text-center sg:tabular-nums"
          type="text"
          inputMode="numeric"
          enterKeyHint="done"
          placeholder="층수"
          disabled={entry.disabled}
          value={entry.value}
          onChange={field.type}
          onBlur={field.blur}
          onInvalid={field.invalid}
          onKeyDown={field.enter}
        />
        {!entry.disabled && (
          <Button
            type="button"
            variant="secondary"
            size="compact"
            className="sg:h-12 sg:w-15 sg:shrink-0 sg:px-1! sg:tabular-nums sg:disabled:text-muted"
            aria-label={entry.step.label}
            disabled={!entry.step.value}
            onClick={field.toggleLanding}
          >
            {entry.step.text}
          </Button>
        )}
      </div>
      {reply && <ReplyComposer.Send command="showCarry" label="층수" disabled={!entry.value} />}
      <Later
        data-act={customer ? 'skip' : undefined}
        className={'floor-unknown sg:col-span-full sg:my-1 ' + (reply ? '' : 'sg:justify-center')}
        aria-pressed={entry.kind === 'skip'}
        onClick={() => select('skip')}
      >
        층수는 아직 미정이에요
      </Later>
    </section>
  );
}
