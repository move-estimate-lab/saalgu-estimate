import { confirmStopFloor } from '../../../entities/address/services/floor-editor';
import { confirmUnitFloor } from '../../../entities/address/services/answers';
import { captureScheduleDates, confirmSchedule } from '../../../entities/schedule/services/schedule-validation';
import type { CasePanelDraft } from '../model/case-edits';

export function captureCaseSection({ section, data }: CasePanelDraft) {
  return {
    dates: captureScheduleDates(data),
    floor: section.kind === 'address' ? data[`f${section.index}`] : undefined,
  };
}

export function confirmCaseSection(
  { section, data }: CasePanelDraft,
  initial: ReturnType<typeof captureCaseSection>,
) {
  switch (section.kind) {
    case 'schedule':
      return confirmSchedule(data, initial.dates);
    case 'floor':
      return confirmStopFloor(data, section.index);
    case 'address':
      confirmUnitFloor(data, section.index, initial.floor);
      return '';
    case 'stopChoice':
    case 'transport':
    case 'plan':
    case 'inventory':
    case 'notes':
      return '';
  }
  const unhandled: never = section;
  throw new Error('지원되지 않는 수정 항목 ' + unhandled);
}
