import type { ReactNode } from 'react';
import { DisclosureSummary } from './DisclosureSummary';

export function InlineHelp({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="sg:min-w-0 sg:break-keep sg:[overflow-wrap:anywhere]" data-inline-help="">
      <DisclosureSummary variant="muted" className="sg:ml-auto sg:w-fit sg:max-w-full sg:gap-2 sg:text-note">
        {label}
      </DisclosureSummary>
      <p className="sg:m-0 sg:rounded-control sg:bg-surface sg:px-3.5 sg:py-3 sg:text-note sg:leading-relaxed sg:text-ink">{children}</p>
    </details>
  );
}
