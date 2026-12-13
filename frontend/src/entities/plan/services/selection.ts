import { applyQuestionScope, setStorage } from '@move-estimate-lab/quote-domain/selection';
import type { EstimateForm } from '../../estimate/model/form';
import { normalizedServiceChoice } from '../model/catalog';
import { kitchenPacking } from '../model/kitchen-packing';
import { chooseVanOption, vanOptions } from '../model/van-options';
import { setScale } from '../model/conditions';

export type PlanAnswer =
  | { kind: 'scope'; value: string }
  | { kind: 'van'; value: string }
  | { kind: 'storage'; enabled: boolean }
  | { kind: 'kitchen' | 'size'; value: string };

// Callers supply the draft they own. Applying an answer never saves or navigates.
export function applyPlanAnswer(estimate: EstimateForm, answer: PlanAnswer, edit?: { serviceOnly?: boolean } | null): boolean {
  switch (answer.kind) {
    case 'scope':
      applyQuestionScope(estimate, normalizedServiceChoice(answer.value), edit);
      break;
    case 'van': {
      const option = vanOptions.find(candidate => candidate.key === answer.value);
      if (!option) return false;
      chooseVanOption(estimate, option);
      break;
    }
    case 'storage':
      setStorage(estimate, answer.enabled);
      break;
    case 'kitchen':
      kitchenPacking.write(estimate, answer.value);
      break;
    case 'size':
      setScale(estimate, answer.value);
      break;
  }
  return true;
}
