import { useId } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { rideAnswer, rideChoices, type RideChoice } from '../../../entities/plan/model/van-trip';

type Props = { estimate: EstimateForm } & (
  | { mode?: 'reply' }
  | { mode: 'field' | 'schedule'; onSelect?: (choice: RideChoice) => void }
);

export function RideReply(props: Props) {
  const name = useId();
  const selected = rideAnswer(props.estimate)?.value;
  if (props.mode === 'field' || props.mode === 'schedule') {
    const { onSelect } = props;
    return (
      <fieldset
        className={
          'sg:m-0 sg:grid sg:min-w-0 sg:gap-1 sg:border-0 sg:p-0 sg:text-center sg:break-keep ' +
          (props.mode === 'schedule' ? 'sg:grid-cols-[1fr_1.4fr_1fr]' : 'sg:grid-cols-3')
        }
      >
        <legend className={props.mode === 'schedule' ? 'sg:sr-only' : 'sg:mb-1 sg:text-note'}>트럭 동승</legend>
        {rideChoices.map((option) => (
          <label
            key={option.value}
            className="sg:relative sg:flex sg:min-h-touch sg:cursor-pointer sg:items-center sg:justify-center sg:rounded-control sg:border sg:border-divider sg:bg-surface sg:text-note sg:font-action sg:has-checked:border-focus sg:has-checked:bg-peach sg:has-checked:text-accent sg:focus-within:outline-2 sg:focus-within:outline-focus"
          >
            <input
              type="radio"
              name={name}
              className="sg:absolute sg:inset-0 sg:m-0 sg:h-full sg:w-full sg:cursor-pointer sg:opacity-0"
              aria-label={'트럭 ' + option.label}
              data-field={onSelect ? undefined : 'rideRequested'}
              defaultChecked={option.value === selected}
              value={option.value}
              onChange={onSelect && (() => onSelect(option.value))}
            />
            {props.mode === 'schedule' ? option.summary : option.short}
          </label>
        ))}
      </fieldset>
    );
  }
  return (
    <div className="sg:grid sg:grid-cols-3 sg:gap-2 sg:max-[360px]:gap-1.5">
      {rideChoices.map((option) => (
        <OptionButton
          key={option.value}
          variant="quick"
          data-act="answerRide"
          data-value={option.value}
          className="sg:text-[15px] sg:px-1! sg:shadow-sm"
          aria-pressed={selected === option.value}
        >
          {option.short}
        </OptionButton>
      ))}
    </div>
  );
}
