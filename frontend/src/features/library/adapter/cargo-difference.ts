import type { CargoItem } from '../../../entities/inventory/model/document';
import type { compareCargo } from '../services/compare-cargo';

type Change = ReturnType<typeof compareCargo>['changes'][number];

export function cargoDifference({ current, saved }: Change) {
  const example = current ?? saved;
  if (!example) throw Error('비교할 품목이 없어요.');
  const both = current && saved;
  const sameSize = !both || current?.specification === saved?.specification;
  const sameNotes = !both || current?.notes.join('\n') === saved?.notes.join('\n');
  const heading = {
    ...example,
    specification: sameSize ? example.specification : '',
    notes: sameNotes ? example.notes : [],
  };
  function value(item?: CargoItem) {
    if (!item) return '없음';
    return [!sameSize && item.specification, item.count + '개', !sameNotes && item.notes.join(' · ')]
      .filter(Boolean)
      .join(' · ');
  }
  return { item: heading, values: { current: value(current), saved: value(saved) } };
}
