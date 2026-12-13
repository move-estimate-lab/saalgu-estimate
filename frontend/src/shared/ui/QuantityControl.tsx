import type { ComponentPropsWithoutRef, ReactNode } from 'react';

const cell =
  'sg:block sg:box-border sg:m-0 sg:h-touch sg:min-h-touch sg:w-full sg:min-w-0 sg:rounded-control sg:border-0 sg:bg-transparent sg:p-0 sg:text-center sg:text-inherit sg:[font:inherit] sg:shadow-none';

function Button({ className = '', ...props }: ComponentPropsWithoutRef<'button'>) {
  return (
    <button
      {...props}
      type="button"
      className={
        cell +
        ' sg:focus-visible:outline-2 sg:focus-visible:outline-focus sg:focus-visible:-outline-offset-2 sg:enabled:active:bg-peach sg:disabled:opacity-45 ' +
        className
      }
    />
  );
}
function Input({ className = '', ...props }: ComponentPropsWithoutRef<'input'>) {
  return (
    <input
      {...props}
      type="number"
      inputMode="numeric"
      className={
        cell +
        ' sg:aria-invalid:pb-4 sg:appearance-[textfield] sg:tabular-nums sg:outline-none sg:[&::-webkit-inner-spin-button]:appearance-none sg:[&::-webkit-outer-spin-button]:appearance-none ' +
        className
      }
    />
  );
}
function Issue({ id }: { id: string }) {
  return (
    <small
      id={id}
      role="alert"
      className="sg:pointer-events-none sg:absolute sg:inset-x-0 sg:bottom-0.5 sg:whitespace-nowrap sg:text-center sg:text-[12px] sg:font-label sg:leading-4 sg:text-error sg:empty:hidden"
    />
  );
}

export function QuantityControl({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span
      className="quantity-stepper sg:relative sg:inline-grid sg:grid-cols-[repeat(3,var(--touch-target))] sg:flex-none sg:items-center sg:rounded-control sg:bg-paper sg:text-ink sg:has-[input:focus]:outline-2 sg:has-[input:focus]:outline-focus sg:has-[input:is([aria-invalid=true],:user-invalid)]:outline-2 sg:has-[input:is([aria-invalid=true],:user-invalid)]:outline-error"
      role="group"
      aria-label={label}
    >
      {children}
    </span>
  );
}
QuantityControl.Input = Input;
QuantityControl.Button = Button;
QuantityControl.Issue = Issue;
