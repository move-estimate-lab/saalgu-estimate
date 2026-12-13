import { useId } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { ChoiceInput } from '../../../shared/ui/ChoiceInput';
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
      <fieldset className="sg:m-0 sg:grid sg:min-w-0 sg:grid-cols-3 sg:gap-2 sg:border-0 sg:p-0 sg:@max-[20rem]/schedule:gap-1.5">
        <legend className={props.mode === 'schedule' ? 'sg:sr-only' : 'sg:mb-1.5 sg:text-note sg:font-label'}>트럭 동승</legend>
        {rideChoices.map((option) => (
          <ChoiceInput
            key={option.value}
            variant="compact"
            type="radio"
            name={name}
            aria-label={'트럭 ' + option.label}
            data-field={onSelect ? undefined : 'rideRequested'}
            defaultChecked={option.value === selected}
            value={option.value}
            onChange={onSelect && (() => onSelect(option.value))}
          >
            {option.short}
          </ChoiceInput>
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
