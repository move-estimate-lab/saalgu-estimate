import { stopPrompts, type StopChoiceEdit } from '../../../entities/address/model/stop-prompts';
import { canAskStopHelpers } from '../../../entities/address/model/transport-options';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { editCommand, stageForStop } from '../../navigation/model/stages';
import { names, truck } from '@move-estimate-lab/quote-domain';

type StopEdit = {
  kind: 'street' | 'route' | 'floor' | 'transport' | 'assistance' | 'note';
  index: StopNumber;
};
type Subject =
  | StopEdit
  | StopChoiceEdit
  | { kind: 'cargoNote' }
  | { kind: 'scope' }
  | { kind: 'schedule'; focus: 'start' | 'pickup' | 'timing' };
export type AnswerSheet = Subject & { title: string; saveLabel?: string };

// The conversation and its estimate use the same isolated edit sessions.
const sheets = new Map<string, AnswerSheet>([
  ['editCargoNote', { kind: 'cargoNote', title: '짐 메모', saveLabel: '저장' }],
  ['editService', { kind: 'scope', title: '이사 방식', saveLabel: '방식 저장' }],
  ['revisedate', { kind: 'schedule', focus: 'start', title: '이사 일정', saveLabel: '일정 저장' }],
  ['storagePlan', { kind: 'schedule', focus: 'pickup', title: '이사 일정', saveLabel: '일정 저장' }],
  ['editStorageTiming', { kind: 'schedule', focus: 'timing', title: '이사 일정', saveLabel: '일정 저장' }],
]);

for (const index of [0, 1] as const) {
  const title = names[index] + ' 주소';
  const stop = { kind: 'route', index, title, saveLabel: '주소 저장' } as const;
  sheets.set('editStreet' + index, { ...stop, kind: 'street' });
  sheets.set('editRouteStop' + index, stop);
  sheets.set(editCommand(stageForStop(index)), stop);
  sheets.set('editFloor' + index, {
    kind: 'floor',
    index,
    title: names[index] + ' 층수',
    saveLabel: '층수 저장',
  });
  sheets.set('transport' + index, { kind: 'transport', index, title: names[index] + ' 운반 방법' });
  sheets.set('note' + index, {
    kind: 'note',
    index,
    title: names[index] + ' 운반 메모',
    saveLabel: '저장',
  });
  sheets.set('carryDetails' + index, {
    kind: 'assistance',
    index,
    title: names[index] + ' 운반',
    saveLabel: '저장',
  });
}

for (const prompt of stopPrompts.entries) {
  const sheet: AnswerSheet = {
    kind: 'stopChoice',
    prompt,
    title: prompt.edit.label,
    saveLabel: prompt.applyOnSelect ? undefined : '저장',
  };
  sheets.set(prompt.edit.action, sheet);
  // An existing history entry might still reference the previous overlay.
  if (prompt.previousSheet) sheets.set(prompt.previousSheet, sheet);
}

export function answerSheetCommand(action: string, size?: string) {
  if (action === 'editService' && size === truck) return 'vanScope';
  if (action === 'unit0' || action === 'unit1' || sheets.has(action)) return action;
}

export function answerSheet(key: string, estimate?: EstimateForm) {
  const sheet = sheets.get(key);
  if (sheet?.kind === 'assistance' && estimate && !canAskStopHelpers(estimate, sheet.index, 'edit')) {
    return sheets.get('note' + sheet.index);
  }
  return sheet;
}
