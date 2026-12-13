import { useState } from 'react';
import type { StaffRequestSummary } from '../contracts/request';
import { matchesStaffFilter, staffListEntry } from '../services/request-list';
export function useRequestList(
  requests: StaffRequestSummary[],
  initialFilter: string,
  onFilter: (value: string) => void,
) {
  const [filter, setFilter] = useState(initialFilter);
  const entries = requests
    .map(staffListEntry)
    .map((entry) => ({ ...entry, visible: matchesStaffFilter(entry, filter) }));
  function changeFilter(value: string) {
    setFilter(value);
    onFilter(value);
  }
  return { entries, hasMatches: entries.some((entry) => entry.visible), filter, changeFilter };
}
