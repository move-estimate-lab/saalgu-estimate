import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { useStopAnswers } from '../hooks/useStopAnswers';
import { helperField } from './CarryHelp';
import { StopChoiceOptions } from './StopChoiceOptions';
import { StopNoteField } from './StopNoteField';

export function CarryDetailsFields({
  estimate,
  index,
  onChange,
  variant = 'transport',
}: {
  estimate: EstimateForm;
  index: StopNumber;
  onChange(): void;
  variant?: 'transport' | 'assistance' | 'note';
}) {
  const { choices, editNote } = useStopAnswers(estimate, index, onChange);
  if (variant === 'note') {
    return <StopNoteField estimate={estimate} index={index} onChange={editNote} standalone />;
  }
  return (
    <>
      {choices.map(({ choice, select }) => {
        const { prompt } = choice;
        if (variant === 'assistance' && prompt.layout !== 'people') return null;
        return prompt.layout === 'people' ? (
          <label key={prompt.id} className="sg:grid sg:gap-2 sg:font-label">
            함께 짐을 들 분{helperField(estimate, index, undefined, true, select)}
          </label>
        ) : (
          <div key={prompt.id} className="sg:grid sg:min-w-0 sg:gap-2">
            <span className="sg:font-label">{prompt.title}</span>
            <StopChoiceOptions choice={choice} onSelect={select} />
          </div>
        );
      })}
      <StopNoteField estimate={estimate} index={index} onChange={editNote} />
    </>
  );
}
