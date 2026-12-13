import type { CargoItem } from '../model/document';
import { CargoDescription } from './CargoDescription';

// Phrasing content works in both an estimate edit trigger and a read-only list.
export function CargoRows({ items }: { items: readonly CargoItem[] }) {
  return (
    <span
      role="list"
      className="sg:grid sg:min-w-0 sg:gap-2 sg:text-start sg:text-[15px] sg:leading-snug sg:text-ink"
    >
      {items.map((item, index) => (
        <span
          role="listitem"
          key={index}
          className="sg:grid sg:min-w-0 sg:grid-cols-[minmax(0,1fr)_auto] sg:items-baseline sg:gap-x-2"
        >
          <CargoDescription item={item} />
          <span className="sg:whitespace-nowrap sg:font-action sg:tabular-nums">{item.count}개</span>
        </span>
      ))}
    </span>
  );
}
