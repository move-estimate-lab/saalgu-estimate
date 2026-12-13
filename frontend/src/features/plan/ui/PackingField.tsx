import { fieldLabel } from '../../../shared/ui/field-style';
import type { ChoiceModel } from '../../../shared/ui/contracts';
import React from 'react';
import { ChoiceField } from '../../../shared/ui/ChoiceField.tsx';
export function PackingField({ field }: { field: ChoiceModel }) {
  return (
    <div className="packing-field sg:grid sg:gap-2">
      <label className={'storage-packing ' + fieldLabel}>
        {field.label}
        <ChoiceField field={field} />
      </label>
      <p
        id={field.hintId}
        className="rate-caption packing-hint sg:m-0 sg:text-note sg:text-muted"
        aria-live="polite"
      >
        {field.help}
      </p>
    </div>
  );
}
