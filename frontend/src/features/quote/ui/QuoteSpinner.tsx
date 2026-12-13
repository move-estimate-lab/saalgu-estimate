// Reserve the indicator's width while the quoted amount changes.
export function QuoteSpinner({ pending }: { pending: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-quote-spinner=""
      className={
        'sg:inline-block sg:size-3 sg:shrink-0 sg:align-middle sg:rounded-full sg:border-2 sg:border-divider sg:border-t-accent ' +
        (pending ? 'sg:motion-safe:animate-spin' : 'sg:invisible')
      }
    />
  );
}
