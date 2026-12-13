import type { EstimateForm, StopNumber } from '../../../entities/estimate/model/form';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { NoteField } from '../../../shared/ui/NoteField';
import { stopNoteExample } from '../../../entities/address/model/transport-options';

export function StopNoteField({
  estimate,
  index,
  onChange,
  standalone = false,
}: {
  estimate: EstimateForm;
  index: StopNumber;
  onChange?: (value: string) => void;
  standalone?: boolean;
}) {
  const field = `n${index}` as const;
  return (
    <NoteField
      label="운반 메모"
      labelMode={standalone ? 'panel' : 'optional'}
      rows={standalone ? 4 : 2}
      submitOnEnter={standalone}
      data-field={onChange ? undefined : field}
      id={standalone ? 'editStopNote' : 'stopNote' + index}
      maxLength={estimateLimits.text}
      placeholder={stopNoteExample(index)}
      defaultValue={estimate[field] || ''}
      onChange={onChange && ((event) => onChange(event.currentTarget.value))}
    />
  );
}
