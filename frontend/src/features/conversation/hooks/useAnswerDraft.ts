import type { TransportChoice } from '../../../entities/address/model/lift-access';
import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { useStopChoiceEditor } from '../../address/hooks/useStopAnswers';
import { writeCargoNote } from '../../../entities/inventory/model/packing-check';
import { stopAnswers } from '../../../entities/address/services/answers';
import { applyPlanAnswer, type PlanAnswer } from '../../../entities/plan/services/selection';
import type { AnswerDraft } from '../model/answer-draft';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { confirmAnswer } from '../services/confirm-answer';

export function useAnswerDraft(draft: AnswerDraft, onApply: (estimate: EstimateForm) => void) {
  const { data, sheet, changes } = draft;
  const revision = useSyncExternalStore(changes.subscribe, changes.version);
  const [issue, setIssue] = useState<{ revision: number; message: string }>();
  function confirm() {
    const message = confirmAnswer(draft);
    if (message) return setIssue({ revision, message });
    onApply(data);
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    confirm();
  }
  function editCargoNote(value: string) {
    writeCargoNote(data, value);
  }
  function choose(answer: PlanAnswer) {
    if (applyPlanAnswer(data, answer, { serviceOnly: true })) changes.publish();
  }
  function transport(method: TransportChoice) {
    if (sheet.kind === 'transport' && stopAnswers.transport(data, sheet.index, method)) onApply(data);
  }
  const field = useStopChoiceEditor(
    data,
    sheet.kind === 'stopChoice' ? sheet : undefined,
    sheet.saveLabel ? changes.publish : confirm,
  );
  return {
    field,
    error: issue?.revision === revision ? issue.message : '',
    actions: { submit, confirm, choose, transport, editCargoNote, refresh: changes.publish },
  };
}
