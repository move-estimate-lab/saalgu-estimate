import { confirmStopFloor } from '../../../entities/address/services/floor-editor';
import { confirmSchedule } from '../../../entities/schedule/services/schedule-validation';
import type { AnswerDraft } from '../model/answer-draft';

export function confirmAnswer({ sheet, data, dates }: AnswerDraft) {
  if (sheet.kind === 'floor') return confirmStopFloor(data, sheet.index);
  if (sheet.kind === 'schedule') return confirmSchedule(data, dates);
  return '';
}
