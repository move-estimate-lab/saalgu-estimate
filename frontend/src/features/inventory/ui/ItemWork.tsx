import { useId } from 'react';
import type { InventoryItem } from '../../../entities/inventory/model/types';
import type { WorkChoice } from '../../../entities/inventory/model/handling';
import type { WorkRow } from '../../../entities/inventory/adapter/work-options';
import { ChoiceInput } from '../../../shared/ui/ChoiceInput';

type Props = {
  row: WorkRow;
  onSelect(item: InventoryItem, choice: WorkChoice): void;
};

export function ItemWork({ row, onSelect }: Props) {
  const group = useId();
  return (
    <div
      role="group"
      aria-label={row.label}
      className="work-options sg:[&_input]:scroll-mt-14 sg:grid sg:min-w-0 sg:items-center sg:gap-1.5 sg:[@media(max-height:620px)]:gap-1 sg:@min-[30rem]/work:grid-cols-[minmax(0,1fr)_minmax(19rem,60%)] sg:@min-[30rem]/work:gap-3"
    >
      <div className="sg:flex sg:min-w-0 sg:items-baseline sg:gap-2 sg:leading-snug">
        <strong className="sg:break-keep sg:font-action sg:[overflow-wrap:anywhere]">{row.title}</strong>
        <span className="sg:shrink-0 sg:text-note sg:text-muted">{row.item.count}개</span>
      </div>
      <div className="sg:grid sg:grid-flow-col sg:auto-cols-fr sg:gap-0.5 sg:rounded-control sg:bg-paper sg:p-1 sg:[@media(max-height:620px)]:py-0.5 sg:@max-[16rem]/work:grid-flow-row sg:@max-[16rem]/work:grid-cols-2 sg:@max-[16rem]/work:[&>label:last-child:nth-child(odd)]:col-span-full">
        {row.options.map(({ key, label, choice }) => (
          <ChoiceInput
            key={key}
            variant="segment"
            type="radio"
            name={group}
            value={choice.answer}
            data-item-work={key}
            checked={row.answer === choice.answer}
            onChange={() => onSelect(row.item, choice)}
          >
            {label}
          </ChoiceInput>
        ))}
      </div>
    </div>
  );
}
