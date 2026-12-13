import type { AriaAttributes } from 'react';
export interface SelectPresentation {
  variant?: 'field' | 'item' | 'add';
  title?: string;
  label: string;
  value: string;
  invalid: AriaAttributes['aria-invalid'];
  disabled: boolean;
  empty: boolean;
}
export interface ChoiceModel {
  label: string;
  binding?: Record<string, string>;
  value?: string;
  hintId?: string;
  help?: string;
  options: ReadonlyArray<{ value: string; label: string; help?: string }>;
}
