import type { ComponentPropsWithRef } from 'react';
import { buttonStyles, type ButtonAppearance } from './button-styles';
export type { ButtonVariant } from './button-styles';

type ButtonProps = ComponentPropsWithRef<'button'> & ButtonAppearance;

export function Button({ variant, size, shape, className = '', ...props }: ButtonProps) {
  return (
    <button
      {...props}
      data-variant={variant}
      className={buttonStyles({ variant, size, shape }) + ' ' + className}
    />
  );
}
