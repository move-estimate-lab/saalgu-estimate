import type { Ref } from 'react';
import type { InventoryItem } from '../../../entities/inventory/model/types';
import { DisclosureSummary } from '../../../shared/ui/DisclosureSummary';
import { movingIllustration } from '../../shell/ui/art';
import { useInventoryWork } from '../hooks/useInventoryWork';
import { ItemWork } from './ItemWork';

type Props = {
  ref?: Ref<HTMLDivElement>;
  items: InventoryItem[];
  expanded?: boolean;
  onChange?: () => void;
};

const total = 'sg:ml-auto sg:shrink-0 sg:text-note sg:font-action sg:text-muted';
const sectionTitle =
  'sg:flex sg:items-center sg:gap-2 sg:break-keep sg:text-balance sg:@max-[10rem]/work:[&_svg]:hidden sg:text-[17px] sg:font-label sg:leading-snug sg:[&_svg]:h-7 sg:[&_svg]:w-9 sg:[@media(max-height:620px)]:text-base sg:[@media(max-height:620px)]:[&_svg]:h-6 sg:[@media(max-height:620px)]:[&_svg]:w-8';

export function InventoryWork({ ref, items, expanded, onChange }: Props) {
  const { selection, select } = useInventoryWork(items, onChange);
  if (!selection.origin.length && !selection.destination.length) return null;
  // Match the panel body padding so the active stop stays above its choices.
  const heading =
    sectionTitle + (expanded ? ' sg:sticky sg:-top-4 sg:z-10 sg:-my-1.5 sg:bg-surface sg:py-1.5' : '');
  const fields = (
    <div
      ref={ref}
      data-inventory-work=""
      className="sg:@container/work sg:grid sg:min-w-0 sg:gap-5 sg:[@media(max-height:620px)]:gap-2 sg:data-[work-tail=short]:pb-12 sg:data-[work-tail=row]:pb-24 sg:data-[work-tail=wrapped]:pb-40 sg:data-[fill-panel]:h-full sg:data-[fill-panel]:grid-rows-[max-content_minmax(calc(100%+2*var(--space-4)),max-content)]"
    >
      {selection.origin.length > 0 && (
        <section
          data-work-stop="origin"
          aria-label="출발지 분해"
          className="sg:grid sg:min-w-0 sg:gap-3 sg:[@media(max-height:620px)]:gap-1.5"
        >
          <h3 className={heading}>
            {movingIllustration('origin')}
            출발지에서 분해할까요?
            {selection.origin.length > 1 && <span className={total}>{selection.origin.length}종</span>}
          </h3>
          {selection.origin.map((row, i) => (
            <ItemWork key={i} row={row} onSelect={select} />
          ))}
        </section>
      )}
      {selection.destination.length > 0 && (
        <section
          data-work-stop="destination"
          aria-label="도착지 작업"
          className="sg:grid sg:content-evenly sg:min-w-0 sg:gap-3 sg:[@media(max-height:620px)]:gap-1.5 sg:border-t sg:border-divider sg:pt-5 sg:[@media(max-height:620px)]:pt-2"
        >
          <h3 className={heading} tabIndex={expanded ? -1 : undefined}>
            {movingIllustration('destination')}
            {selection.destinationQuestion}
            {selection.destination.length > 1 && <span className={total}>{selection.destination.length}종</span>}
          </h3>
          {selection.destination.map((row, i) => (
            <ItemWork key={i} row={row} onSelect={select} />
          ))}
        </section>
      )}
    </div>
  );
  if (expanded) return fields;
  return (
    <details className="sg:mt-2 sg:border-t sg:border-divider sg:open:pb-2">
      <DisclosureSummary className="sg:gap-2 sg:min-h-[52px] sg:[&>span:last-child]:ml-1">
        {selection.title}
        <span className="sg:ml-auto sg:text-note sg:font-action sg:text-muted">{selection.summary}</span>
      </DisclosureSummary>
      {fields}
    </details>
  );
}
