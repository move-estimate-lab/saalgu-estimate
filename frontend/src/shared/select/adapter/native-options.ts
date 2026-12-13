import type { SelectOption } from '../services/options';

export function readSelectOptions(select: HTMLSelectElement): SelectOption[] {
  return Array.from(select.options).flatMap(option => {
    const group = option.closest('optgroup');
    if (option.disabled || option.hidden || group?.disabled || group?.hidden) return [];
    return [{
      label: option.text, index: option.index, value: option.value, group: group?.label ?? '',
      selected: option.selected, help: option.dataset.description,
      groupHelp: group?.dataset.description,
    }];
  });
}
