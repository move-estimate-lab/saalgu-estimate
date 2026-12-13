import type { MouseEventHandler } from 'react';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import type { vanScopeView } from '../van-plan';

type Props = {
  option: ReturnType<typeof vanScopeView>['options'][number];
  selected: boolean;
  onSelect?: MouseEventHandler<HTMLButtonElement>;
};

// The conversation commits a choice. In a comparison the same card only
// previews it, and the panel action commits it.
export function VanOptionCard({ option, selected, onSelect }: Props) {
  return (
    <OptionButton variant="row" aria-pressed={selected}
      className="sg:justify-between sg:[@media(max-height:568px)]:py-1! sg:[@media(max-height:568px)]:px-3! sg:[&_svg]:size-4 sg:[&_svg]:text-muted sg:[@media(max-height:540px)]:data-[value=unsure]:justify-center sg:[@media(max-height:540px)]:data-[value=unsure]:[&_svg]:hidden sg:[@media(max-height:540px)]:data-[value=unsure]:[&_b]:mx-auto"
      data-act={onSelect ? 'vanOption' : undefined} data-tool={onSelect ? undefined : 'previewVan'}
      data-value={option.key} onClick={onSelect}>
      <span className="sg:grid sg:min-w-0 sg:flex-1 sg:gap-1 sg:[@media(max-height:568px)]:gap-0">
        <span className="sg:flex sg:flex-wrap sg:items-baseline sg:gap-x-2">
          <b>{option.title}</b>
          {option.price && (
            <strong className="sg:ml-auto sg:whitespace-nowrap sg:text-note sg:font-label sg:tabular-nums">
              {onSelect && '예상 '}{option.price}
            </strong>
          )}
        </span>
        {option.detail && <small className="sg:text-[14px] sg:font-normal sg:leading-snug sg:text-muted sg:break-keep">{option.detail}</small>}
      </span>
      {onSelect && <ActionIcon name="next" />}
    </OptionButton>
  );
}
