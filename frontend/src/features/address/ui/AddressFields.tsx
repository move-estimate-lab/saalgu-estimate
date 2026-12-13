import type { TransportChoice } from '../../../entities/address/model/lift-access';
import { useState } from 'react';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { fieldLabel } from '../../../shared/ui/field-style';
import { TextInput } from '../../../shared/ui/TextInput';
import { transportQuestion } from '../services/transport-question';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { unitAddress } from '../../../entities/address/model/place';
import { textValue } from '../../../shared/model/text';
import { movingIllustration } from '../../shell/ui/art';
import { isGroundFloor, names } from '@move-estimate-lab/quote-domain';
function UnitAddressField({
  data,
  i,
  attributes,
  onCommit,
  disabled,
  labelMode = 'field',
}: {
  data: EstimateForm;
  i: StopNumber;
  disabled?: boolean;
  labelMode?: 'panel' | 'field';
  attributes?: Record<string, string>;
  onCommit?: (value: string) => void;
}) {
  const [entry, setEntry] = useState<string | null>(null);
  const current = textValue(unitAddress.text(data, i));
  const input =
    onCommit || disabled !== undefined
      ? {
          value: disabled ? '' : (entry ?? current),
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => setEntry(e.currentTarget.value),
          onBlur: () => {
            if (!onCommit) return;
            if (entry !== null) onCommit(entry);
            setEntry(null);
          },
        }
      : { defaultValue: current };
  return (
    <label className={'unit-address-label ' + fieldLabel}>
      <span className={labelMode === 'panel' ? 'sg:sr-only' : undefined}>
        상세주소 <small className="sg:text-note sg:font-normal sg:text-muted">(선택)</small>
      </span>
      <TextInput
        maxLength={estimateLimits.text}
        className="sg:disabled:bg-paper"
        disabled={disabled}
        type="text"
        enterKeyHint="done"
        {...attributes}
        {...input}
        placeholder={disabled ? '주소를 정한 뒤 입력' : '예) 101동 502호'}
      />
    </label>
  );
}
type TransportProps = { data: EstimateForm; index: StopNumber };
function TransportChoices({
  data,
  index,
  onSelect,
  audience = 'customer',
}: TransportProps & { onSelect?: (method: TransportChoice) => void; audience?: 'customer' | 'staff' }) {
  const staff = audience === 'staff';
  const { ground, cards, restrictions } = transportQuestion(data, index, audience);
  const card = (choice) => {
    const { action, detail, selected, title, groundAnswer, unsure, method } = choice;
    return (
      <OptionButton
        variant="row"
        key={action}
        className="carry sg:grid sg:min-h-[64px] sg:py-2! sg:[@media(max-height:680px)]:min-h-[54px] sg:[@media(max-height:680px)]:py-1! sg:[@media(max-height:540px)]:min-h-[46px]! sg:[@media(max-height:540px)]:py-0.5! sg:[@media(max-height:540px)]:gap-y-0 sg:max-[360px]:px-2! sg:w-full sg:grid-cols-[36px_minmax(0,1fr)_auto] sg:items-center sg:gap-x-2.5 sg:gap-y-0.5 sg:text-left sg:[&>svg]:col-start-1 sg:[&>svg]:row-span-2 sg:[&>svg]:row-start-1 sg:[&>svg]:size-9"
        data-act={onSelect ? undefined : action}
        onClick={onSelect ? () => onSelect(method) : undefined}
        aria-pressed={selected}
        aria-label={staff && unsure ? title : undefined}
      >
        {movingIllustration(choice.illustration)}
        <strong
          className={
            'sg:col-start-2 sg:row-start-1 sg:flex sg:items-center sg:gap-1.5 sg:break-keep sg:text-base sg:[@media(max-height:540px)]:text-[15px] sg:leading-snug sg:font-label' +
            (groundAnswer || unsure ? ' sg:col-span-2' : '') +
            (staff && unsure ? ' sg:row-span-2' : '')
          }
        >
          {title}
          {selected && (
            <span
              aria-hidden="true"
              className="sg:grid sg:size-4 sg:shrink-0 sg:place-items-center sg:rounded-full sg:bg-action sg:bg-[image:var(--badge-check)] sg:bg-center sg:bg-[length:75%] sg:bg-no-repeat"
            />
          )}
        </strong>
        <span className="sg:contents">
          {!groundAnswer && !(staff && unsure) && (
            <small
              className={
                'sg:col-start-2 sg:row-start-2 sg:text-[14px] sg:[@media(max-height:540px)]:text-[13px] sg:leading-snug sg:font-normal sg:text-muted' +
                (unsure ? ' sg:col-span-2' : '')
              }
            >
              {detail}
            </small>
          )}
          {!unsure && (
            <small
              className={
                'fee sg:m-0 sg:break-keep sg:text-note sg:font-label sg:tabular-nums ' +
                (groundAnswer
                  ? 'sg:col-span-2 sg:col-start-2 sg:row-start-2 sg:text-muted'
                  : 'sg:col-start-3 sg:row-span-2 sg:row-start-1 sg:text-right sg:text-ink')
              }
            >
              {choice.price}
            </small>
          )}
        </span>
      </OptionButton>
    );
  };
  return (
    <div className="transport-options">
      {ground ? (
        <p className="rate-caption sg:mb-2 sg:text-note sg:leading-normal sg:text-muted sg:break-keep">
          현관 앞이나 반 층 계단도 포함해 주세요.
        </p>
      ) : (
        ''
      )}
      <div className="carry-grid sg:grid sg:gap-2 sg:[@media(max-height:600px)]:gap-1">{cards.map(card)}</div>
      {onSelect && restrictions.length > 0 && (
        <fieldset className="sg:mt-3">
          <legend className="sg:mb-1.5 sg:p-0 sg:text-note sg:font-label sg:text-muted">
            엘리베이터를 쓸 수 없다면
          </legend>
          <div className="sg:grid sg:grid-cols-2 sg:gap-2">
            {restrictions.map(({ value, label, selected }) => (
              <OptionButton
                key={value}
                variant="quick"
                aria-pressed={selected}
                className="sg:py-1! sg:text-note!"
                onClick={() => onSelect({ restriction: value })}
              >
                {label}
              </OptionButton>
            ))}
          </div>
        </fieldset>
      )}
    </div>
  );
}
function TransportQuestion({
  data,
  index,
  surface = 'form',
}: TransportProps & { surface?: 'form' | 'chat' }) {
  if (surface === 'chat')
    return (
      <section className="quick-transport question">
        <TransportChoices data={data} index={index} />
      </section>
    );
  const ground = isGroundFloor(data, index);
  return (
    <section className="quick-transport question sg:rounded-[6px_20px_20px_20px] sg:bg-surface sg:px-[var(--panel-pad,18px)] sg:mt-4 sg:py-[19px] sg:[@media(max-height:680px)]:mt-2 sg:[@media(max-height:680px)]:px-2 sg:[@media(max-height:680px)]:py-2.5">
      <h2 className="carry-heading sg:[@media(max-height:680px)]:sr-only sg:m-0 sg:text-[length:var(--question-size)] sg:leading-[1.34] sg:font-[var(--weight-question)] sg:text-ink sg:mb-3">
        {ground ? '짐을 옮길 때 계단을 지나나요?' : names[index] + ' 운반 방법'}
      </h2>
      <TransportChoices data={data} index={index} />
    </section>
  );
}
export { UnitAddressField, TransportQuestion, TransportChoices };
