import { names } from '@move-estimate-lab/quote-domain';
import type { StopChoiceEdit } from '../../../entities/address/model/stop-prompts';
import { stopChoices } from '@move-estimate-lab/quote-domain/estimate-record';
import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';

const standalone = {
  plan: ['이사 방식', '이사 방식 저장'],
  schedule: ['이사 일정·보관', '일정 저장'],
  inventory: ['짐 목록', '짐 목록 저장'],
  notes: ['고객 요청·통화 메모', '메모 저장'],
} as const;

const locations = ['origin', 'destination'] as const;
const stopEditors = {
  address: { suffix: '', label: '주소', save: '' },
  floor: { suffix: 'Floor', label: '층수', save: '층수 저장' },
  transport: { suffix: 'Carry', label: '운반', save: '운반 조건 저장' },
} as const;

export type GeneralSection = keyof typeof standalone;
export type CaseSection =
  | { kind: GeneralSection }
  | StopChoiceEdit
  | { kind: keyof typeof stopEditors; index: StopNumber };

// The before tab can still show a question that the latest revision made
// inapplicable. Edit the current method instead of reviving a stale answer.
export function currentSection(section: CaseSection, estimate: EstimateForm): CaseSection {
  if (section.kind !== 'stopChoice') return section;
  const { index, field } = section.prompt;
  return stopChoices.available(estimate, index, field, 'edit') ? section : { kind: 'transport', index };
}

export function caseSectionView(section: CaseSection) {
  if (section.kind === 'stopChoice')
    return { key: section.prompt.id, title: section.prompt.edit.label, saveLabel: '저장' };
  if ('index' in section) {
    const stop = names[section.index];
    const editor = stopEditors[section.kind];
    return {
      key: locations[section.index] + editor.suffix,
      title: stop + ' ' + editor.label,
      saveLabel: editor.save || stop + ' 저장',
    };
  }
  const [title, saveLabel] = standalone[section.kind];
  return { key: section.kind, title, saveLabel };
}
