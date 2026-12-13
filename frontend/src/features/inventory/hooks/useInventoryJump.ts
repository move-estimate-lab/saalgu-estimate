import { useLayoutEffect, useRef, useState } from 'react';
import type { InventoryListSummary } from '../adapter/list-summary';
import { pinnedHeading } from '../../../shared/ui/pinned-region';
import { highlightUpdate } from '../../../shared/ui/highlight-update';
import { visibleBounds } from '../../shell/controller/reading-position';

type Recent = NonNullable<InventoryListSummary['recent']>;
type Jump = { recent: Recent; entry: Recent['entries'][number]; above: boolean };

// A row can intersect the viewport while the pinned toolbar or quote dock covers its quantity.
function scrollport(row: HTMLElement) {
  const container = row.closest<HTMLElement>('.panel-body');
  const toolbar = pinnedHeading(row);
  const bounds = container?.getBoundingClientRect() ?? visibleBounds({ padded: false });
  const top = Math.max(bounds.top, toolbar?.getBoundingClientRect().bottom ?? 0);
  const pinnedTop = bounds.top + (toolbar?.getBoundingClientRect().height ?? 0);
  return { top, pinnedTop, bottom: bounds.bottom, container: container ?? window };
}

function rowPosition(row: HTMLElement) {
  const { top, bottom, pinnedTop } = scrollport(row);
  const rect = row.getBoundingClientRect();
  if (rect.top < top - 1) return 'above';
  if (rect.bottom > bottom + 1 && (rect.height <= bottom - pinnedTop || rect.top > pinnedTop + 1))
    return 'below';
  return 'visible';
}

export function useInventoryJump(recent: Recent | undefined) {
  const marker = useRef<HTMLDivElement>(null);
  const destination = useRef<HTMLElement | null>(null);
  const [jump, setJump] = useState<Jump>();
  useLayoutEffect(() => {
    const list = marker.current?.closest('.inventory-main')?.querySelector('.inventory-items');
    if (!recent || !list) return;
    const rows = Array.from(list.querySelectorAll<HTMLElement>('.item-row'));
    const index = recent.entries.findIndex((_, i) => {
      const row = rows[recent.first + i];
      return row && rowPosition(row) !== 'visible';
    });
    if (index === -1) return;
    const entry = recent.entries[index];
    const target = rows[recent.first + index];
    destination.current = target;
    const { container } = scrollport(target);
    const check = () => {
      const position = rowPosition(target);
      if (position === 'visible') {
        setJump(undefined);
        highlightUpdate(target, 'row');
        disconnect();
        return;
      }
      const above = position === 'above';
      setJump((current) =>
        current?.recent === recent && current.above === above ? current : { recent, entry, above },
      );
    };
    const observer = new ResizeObserver(check);
    function disconnect() {
      destination.current = null;
      observer.disconnect();
      container.removeEventListener('scroll', check);
      window.visualViewport?.removeEventListener('resize', check);
    }
    observer.observe(target);
    if (container instanceof Element) observer.observe(container);
    container.addEventListener('scroll', check, { passive: true });
    window.visualViewport?.addEventListener('resize', check);
    check();
    return disconnect;
  }, [recent]);

  function reveal() {
    if (!jump || jump.recent !== recent) return;
    const target = destination.current;
    if (!target?.isConnected) return;
    const { pinnedTop: top, bottom, container } = scrollport(target);
    const rect = target.getBoundingClientRect();
    const delta = rect.top - top - Math.max(0, (bottom - top - rect.height) / 2);
    target.focus({ preventScroll: true });
    container.scrollBy({
      top: delta,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    });
  }
  return {
    marker,
    entry: jump && jump.recent === recent ? jump.entry : undefined,
    above: jump?.above,
    reveal,
  };
}
