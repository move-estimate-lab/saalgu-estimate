import type { ComponentPropsWithoutRef } from 'react';

type CheckboxProps = Omit<ComponentPropsWithoutRef<'input'>, 'type'> & {
  sizeVariant?: 'normal' | 'compact';
};

export function Checkbox({ className = '', sizeVariant = 'normal', ...props }: CheckboxProps) {
  const size = sizeVariant === 'compact' ? 'sg:size-5' : 'sg:size-[22px]';
  return (
    <input
      type="checkbox"
      {...props}
      className={[
        'sg:appearance-none sg:grid sg:place-content-center sg:box-border sg:flex-none sg:min-w-0 sg:min-h-0 sg:m-0 sg:p-0 sg:rounded-[7px] sg:border-[1.5px] sg:border-solid sg:border-muted sg:bg-surface sg:shadow-none sg:cursor-pointer',
        "sg:checked:border-focus sg:checked:bg-disabled-action sg:checked:after:content-[''] sg:checked:after:w-[10px] sg:checked:after:h-[5px] sg:checked:after:border-solid sg:checked:after:border-on-action sg:checked:after:border-[0_0_2px_2px] sg:checked:after:-translate-y-px sg:checked:after:-rotate-45",
        "sg:indeterminate:border-focus sg:indeterminate:bg-disabled-action sg:indeterminate:after:content-[''] sg:indeterminate:after:h-[2px] sg:indeterminate:after:w-[11px] sg:indeterminate:after:bg-on-action",
        size,
        className,
      ].join(' ')}
    />
  );
}
