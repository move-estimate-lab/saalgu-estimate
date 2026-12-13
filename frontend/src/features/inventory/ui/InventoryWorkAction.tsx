import type { RefObject } from 'react';
import type { WorkVisit } from '../model/editor';
import { destinationWorkLink } from '../../../entities/inventory/adapter/work-options';
import type { InventoryItem } from '../../../entities/inventory/model/types';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { Button } from '../../../shared/ui/Button';
import { useWorkDestination } from '../hooks/useWorkDestination';
import { inventoryAction } from './inventory';

type Props = {
  items: InventoryItem[];
  action: { command: string; label: string };
  listRef: RefObject<HTMLDivElement | null>;
  visit?: WorkVisit;
};

export function InventoryWorkAction({ items, action, listRef, visit }: Props) {
  const label = destinationWorkLink(items);
  const { showLink, reveal } = useWorkDestination({ listRef, visit, enabled: Boolean(label) });
  if (!showLink) return inventoryAction(action);
  return (
    <Button
      type="button"
      variant="primary"
      className="go sg:inline-flex sg:items-center sg:justify-center sg:gap-1 sg:[&_svg]:size-4"
      onClick={reveal}
    >
      {label}
      <span className="sg:rotate-90">
        <ActionIcon name="next" />
      </span>
    </Button>
  );
}
