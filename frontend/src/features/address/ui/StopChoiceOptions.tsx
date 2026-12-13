import type { StopChoiceView } from '../../../entities/address/model/stop-prompts';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { ActionIcon } from '../../../shared/ui/ActionIcon';

type Props = {
  choice: StopChoiceView;
  onSelect?: (value: string) => void;
};

// Chat advances immediately. In a form the parent controls when a draft is saved.
export function StopChoiceOptions({ choice, onSelect }: Props) {
  const { prompt } = choice;
  const people = prompt.layout === 'people';
  return (
    <div
      role="group"
      aria-label={prompt.question}
      className={people ? 'sg:grid sg:grid-cols-3 sg:gap-2' : 'sg:grid sg:gap-2'}
    >
      {prompt.options.map(({ value, label, undecided }) => {
        const pressed = choice.value === value;
        const quick = people && !undecided;
        return (
          <OptionButton
            key={value}
            variant={quick ? 'quick' : 'row'}
            className={
              quick
                ? 'sg:min-h-14'
                : 'sg:col-span-full sg:justify-between sg:break-keep sg:text-note sg:font-action sg:[&_svg]:size-4 sg:[&_svg]:shrink-0'
            }
            data-act={onSelect ? undefined : 'answerStopChoice'}
            data-value={value}
            onClick={onSelect && (() => onSelect(value))}
            aria-pressed={pressed}
          >
            {label}
            {!quick && (pressed ? <ActionIcon name="check" /> : !onSelect && <ActionIcon name="next" />)}
          </OptionButton>
        );
      })}
    </div>
  );
}
