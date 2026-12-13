import { optionSearch } from './search';

export interface SelectOption {
  index: number;
  value: string;
  label: string;
  group: string;
  selected: boolean;
  groupHelp?: string;
  help?: string;
}

export interface OptionRow {
  label: string;
  selected?: boolean;
  index?: number;
  group?: string;
  help?: string;
  kind?: string;
}

export function visibleOptionRows(options: SelectOption[], query: string, group?: string) {
  const search = optionSearch(query);
  const rows: OptionRow[] = [];
  const groups = new Map<string, OptionRow>();
  for (const option of options) {
    if (group && group !== option.group) continue;
    if (option.group && !group && !search.active) {
      let row = groups.get(option.group);
      if (!row) {
        row = { label: option.group, group: option.group, kind: 'choice-group', help: option.groupHelp };
        groups.set(option.group, row);
        rows.push(row);
      }
      if (option.selected) row.selected = true;
    } else if (search.matches(option.group + option.label)) {
      rows.push({ label: option.label, index: option.index, selected: option.selected, help: option.help });
    }
  }
  const selected = rows.findIndex(row => row.selected);
  if (selected > 0 && !options.some(option => option.help)) rows.unshift(...rows.splice(selected, 1));
  return rows;
}
