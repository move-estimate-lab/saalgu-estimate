import { Button } from '../../../shared/ui/Button';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { UpdatedValue } from '../../../shared/ui/UpdatedValue';
import type { InventoryListSummary } from '../adapter/list-summary';
import { useInventoryJump } from '../hooks/useInventoryJump';

export function InventoryIndex({ summary }: { summary: InventoryListSummary }) {
  const { total, recent } = summary;
  const { marker, entry, above, reveal } = useInventoryJump(recent);
  return (
    <div
      ref={marker}
      className="sg:flex sg:min-h-touch sg:min-w-0 sg:items-center sg:justify-end sg:gap-2 sg:text-note"
    >
      {!entry && total !== 0 && (
        <span className="sg:shrink-0 sg:pr-1 sg:font-label sg:text-muted sg:tabular-nums">
          <UpdatedValue>{total == null ? '담은 짐' : '담은 짐 ' + total + '개'}</UpdatedValue>
        </span>
      )}
      <span className="sg:sr-only" aria-live="polite" aria-atomic="true">
        {recent?.announcement}
      </span>
      {entry && recent && (
        <Button
          type="button"
          variant="link"
          size="compact"
          data-inventory-jump=""
          title={entry.name}
          className="sg:inline-flex sg:min-w-0 sg:items-center sg:justify-end sg:gap-1 sg:text-accent sg:tabular-nums sg:[&_svg]:size-4"
          onClick={reveal}
        >
          <span className="sg:truncate">{entry.name}</span>
          <span className="sg:shrink-0">
            {entry.quantity}
            {recent.others && ' ' + recent.others}
          </span>
          <span className="sg:sr-only">목록에서 보기</span>
          <span className={above ? 'sg:-rotate-90' : 'sg:rotate-90'}>
            <ActionIcon name="next" />
          </span>
        </Button>
      )}
    </div>
  );
}
