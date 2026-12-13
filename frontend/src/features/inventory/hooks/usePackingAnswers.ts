import type { LooseBreakdown } from '@move-estimate-lab/quote-domain/estimate-record';
import { recordBreakdown } from '../../../entities/inventory/model/loose-items';
import { useReducer } from 'react';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import {
  answerBoxCount,
  writePackingAnswer,
  type PackingAnswerField,
} from '../../../entities/inventory/model/packing-check';

export function usePackingAnswers(estimate: EstimateForm, persist: () => void) {
  const [, redraw] = useReducer((revision) => revision + 1, 0);
  function changed() {
    redraw();
    persist();
  }
  return {
    select(field: PackingAnswerField, answer: string) {
      writePackingAnswer(estimate, field, answer);
      changed();
    },
    setBreakdown(detail: LooseBreakdown) {
      recordBreakdown(estimate,detail);
      changed();
    },
    setBoxCount(count?: number) {
      answerBoxCount(estimate, count);
      changed();
    },
  };
}
