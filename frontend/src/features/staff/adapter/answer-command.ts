import { submittedConditions } from '../../../entities/estimate/adapter/submitted-conditions';
import type { StaffCase } from '../model/active-case';
import type { CasePanelDraft } from '../model/case-edits';
import type { StaffAnswerCommand } from '../contracts/request';

export function answerCommand(record: StaffCase, draft: CasePanelDraft): StaffAnswerCommand {
  return {
    ...record.owner,
    revision: record.revision,
    conditions: submittedConditions(draft.data),
    answers: Object.entries(draft.notes)
      .filter(([item, value]) => value !== (draft.previousNotes[item] || ''))
      .map(([item, value]) => ({ field: 'note' as const, item, value })),
  };
}
