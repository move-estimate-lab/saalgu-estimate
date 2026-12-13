import { createAnswerDraft, type AnswerDraft } from '../features/conversation/model/answer-draft';
import type { AnswerSheet } from '../features/conversation/model/answer-sheet';
import type { EstimateForm } from '../entities/estimate/model/form';

// The main sheet, nested tools and their browser history share one owner.
let current: AnswerDraft | undefined;

export const answerSession = {
  open(sheet: AnswerSheet, source: EstimateForm) {
    current = createAnswerDraft(sheet, source);
    return current;
  },
  get active() {
    return current;
  },
  get schedule() {
    return current?.sheet.kind === 'schedule' ? current : undefined;
  },
  get scope() {
    return current?.sheet.kind === 'scope' ? current : undefined;
  },
  close() {
    current = undefined;
  },
};
