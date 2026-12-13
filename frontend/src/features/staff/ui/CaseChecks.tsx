import { useId } from 'react';
import { Checkbox } from '../../../shared/ui/Checkbox';
import { CheckboxLabel } from '../../../shared/ui/CheckboxLabel';
import type { ReviewRow } from '../adapter/review-checks';
import { useCaseSession } from '../hooks/useCaseSession';
import { useCaseChecks } from '../hooks/useCaseChecks';
import { CaseSidebarSection } from './CaseSidebarSection';

export function CaseChecks({ items }: { items: ReviewRow[] }) {
  const { header: record } = useCaseSession();
  const titleId = useId();
  const { busy, error, checked, saving, toggle } = useCaseChecks();
  return (
    <CaseSidebarSection className="case-checks">
      <div className="sg:flex sg:items-center sg:justify-between sg:gap-1">
        <h2 id={titleId} className="sg:m-0 sg:text-[16px] sg:font-label sg:leading-snug">
          통화 때 확인
        </h2>
        {record.viewVersion === 'before' && <span className="sg:text-note sg:text-muted">상담 후 기준</span>}
      </div>
      <div
        role="group"
        aria-labelledby={titleId}
        aria-busy={busy}
        className="sg:-my-1 sg:divide-y sg:divide-divider"
      >
        {items.map((item) => (
          <CheckboxLabel key={item.id}>
            <Checkbox
              sizeVariant="compact"
              checked={checked(item)}
              aria-disabled={saving(item)}
              onChange={() => toggle(item)}
            />
            <span
              className={
                checked(item) ? 'sg:text-muted sg:line-through sg:font-normal' : 'sg:font-action sg:text-ink'
              }
            >
              {item.label}
            </span>
          </CheckboxLabel>
        ))}
      </div>
      {error && (
        <span role="alert" className="sg:text-note sg:text-error">
          {error}
        </span>
      )}
    </CaseSidebarSection>
  );
}
