import type { ChangeEvent } from 'react';
import type { ChoiceModel } from './contracts';

// Both estimate and consultation forms keep the native input as their form contract.
export function ChoiceField({ field, onSelect }: {
  field: ChoiceModel;
  onSelect?: (value: string) => void;
}) {
  const value = field.value || '';
  const selection = onSelect
    ? { value, onChange: (event: ChangeEvent<HTMLSelectElement>) => onSelect(event.currentTarget.value) }
    : { defaultValue: value };
  return (
    <select
      {...field.binding}
      {...selection}
      aria-label={field.label}
      aria-describedby={field.hintId}
    >
      <option hidden disabled value="">
        선택하기
      </option>
      {field.options.map((option) => (
        <option key={option.value} value={option.value} data-description={option.help}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
