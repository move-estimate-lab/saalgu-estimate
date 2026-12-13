import { createDraftChanges } from '../../../shared/model/draft-changes';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { captureScheduleDates } from '../../../entities/schedule/services/schedule-validation';
import { applyPlanAnswer } from '../../../entities/plan/services/selection';
import type { AnswerSheet } from './answer-sheet';

// A calendar or comparison can update the same draft from a separate React root.
// Changes never reach the question behind the sheet until commit.
export function createAnswerDraft(sheet: AnswerSheet, source: EstimateForm) {
  const data = structuredClone(source);
  const dates = captureScheduleDates(source);
  if (sheet.kind === 'schedule' && sheet.focus === 'pickup' && !dates.storage) {
    applyPlanAnswer(data, { kind: 'storage', enabled: true });
  }
  return { sheet, data, dates, changes: createDraftChanges() };
}

export type AnswerDraft = ReturnType<typeof createAnswerDraft>;
