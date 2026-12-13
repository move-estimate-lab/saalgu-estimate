import type { TransportChoice } from '../../../entities/address/model/lift-access';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { stopPrompts, type StopChoiceEdit, type StopPrompt } from '../../../entities/address/model/stop-prompts';
import { stopAnswers } from '../../../entities/address/services/answers';

function choiceField(estimate: EstimateForm, prompt: StopPrompt, onChange: () => void) {
  return {
    choice: stopPrompts.view(estimate, prompt),
    select(value: string) {
      if (stopAnswers.choice(estimate, prompt.editor, value)) onChange();
    },
  };
}

export function useStopChoiceEditor(
  estimate: EstimateForm,
  editor: StopChoiceEdit | undefined,
  onChange: () => void,
) {
  return editor && choiceField(estimate, editor.prompt, onChange);
}

export function useStopAnswers(estimate: EstimateForm, index: StopNumber, onChange: () => void) {
  return {
    choices: stopPrompts.applicable(estimate, index, 'edit').map((prompt) => choiceField(estimate, prompt, onChange)),
    selectMethod(method: TransportChoice) {
      if (stopAnswers.transport(estimate, index, method)) onChange();
    },
    editNote(value: string) {
      stopAnswers.note(estimate, index, value);
    },
  };
}
