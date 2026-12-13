// Text fields share border, type, focus and error states across all estimate surfaces.
export const fieldControl = [
  'sg:box-border sg:block sg:w-full sg:min-w-0 sg:min-h-[46px] sg:m-0 sg:rounded-control sg:border sg:border-solid sg:border-field sg:bg-surface sg:px-3 sg:py-2 sg:text-base sg:text-ink sg:font-normal sg:leading-[1.45]',
  'sg:focus:border-focus sg:focus:outline-2 sg:focus:outline-[var(--field-focus-ring)] sg:focus:outline-offset-1 sg:aria-invalid:border-error sg:user-invalid:border-error sg:disabled:bg-paper sg:disabled:text-muted',
].join(' ');
export const fieldLabel = 'sg:grid sg:min-w-0 sg:gap-2 sg:m-0 sg:text-ink sg:font-label';
