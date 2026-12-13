import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { NoteField } from '../../../shared/ui/NoteField';
import type { InventoryTarget } from '../model/types';

type Props = { inventory: Pick<InventoryTarget, 'cargo'> } & (
  | { surface: 'list' | 'recap' }
  | { surface: 'panel'; onChange(value: string): void }
);

export function CargoNoteField(props: Props) {
  const panel = props.surface === 'panel';
  return (
    <NoteField
      label="짐 메모"
      labelMode={panel ? 'panel' : 'optional'}
      rows={panel ? 4 : 2}
      submitOnEnter={panel}
      data-cargo-draft={props.surface === 'list' ? '' : undefined}
      data-field={props.surface === 'recap' ? 'cargo' : undefined}
      maxLength={estimateLimits.text}
      placeholder="예) 책상 다리는 분리해 둘게요"
      defaultValue={props.inventory.cargo ?? ''}
      onChange={panel ? (event) => props.onChange(event.currentTarget.value) : undefined}
    />
  );
}
