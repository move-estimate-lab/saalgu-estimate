import type { ComponentPropsWithRef } from 'react';
import { fieldControl } from './field-style';

export function TextInput({ className = '', ...props }: ComponentPropsWithRef<'input'>) {
  return <input {...props} className={['text-entry', fieldControl, className].join(' ')} />;
}
