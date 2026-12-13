import { sizes, truck, unknown } from '@move-estimate-lab/quote-domain';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { OptionButton } from '../../../shared/ui/OptionButton';
import { ActionIcon } from '../../../shared/ui/ActionIcon';
import { movingVan } from '../../shell/ui/MovingVan';
import { areas } from '../../../entities/plan/model/catalog';

function HomeSizeChoices({
  estimate,
  onSelect,
}: {
  estimate: Pick<EstimateForm, 'size'>;
  onSelect?: (size: string) => void;
}) {
  return (
    <>
      <div className="grid sizes sg:grid sg:grid-cols-2 sg:gap-2.5 sg:@container/sizes">
        {sizes.map((value, i) => (
          <OptionButton
            key={value}
            variant="tile"
            className="sg:min-h-[84px] sg:[@media(max-height:620px)]:min-h-[68px] sg:[@media(max-height:620px)]:gap-1! sg:[@media(max-height:620px)]:py-1.5! sg:w-full sg:break-keep sg:tabular-nums sg:shadow-sm sg:@max-[15rem]/sizes:px-1! sg:@max-[11.5rem]/sizes:col-span-2 sg:@max-[11.5rem]/sizes:gap-0.5!"
            data-key={onSelect ? undefined : 'size'}
            data-value={value}
            onClick={onSelect && (() => onSelect(value))}
            aria-pressed={estimate.size === value}
          >
            <span className="sg:text-xl sg:font-semibold sg:@max-[13.5rem]/sizes:text-[1.125rem] sg:@max-[15rem]/sizes:leading-tight">{value}</span>
            <small className="sg:text-note sg:font-normal sg:text-muted sg:@max-[15rem]/sizes:leading-tight sg:@max-[13.5rem]/sizes:text-[.85rem]">{areas[i]}</small>
          </OptionButton>
        ))}
      </div>
      <div className="center sg:mt-2.5 sg:mb-5 sg:[@media(max-height:620px)]:mb-2 sg:[@media(max-height:620px)]:in-[[data-chat-question=size]]:my-0">
        <OptionButton
          type="button"
          variant="quick"
          aria-pressed={estimate.size === unknown}
          className="sg:text-note sg:[@media(max-height:620px)]:py-1.5! sg:[&>svg]:size-4 sg:[&>svg]:text-muted"
          data-act={onSelect ? undefined : 'unknown'}
          onClick={onSelect && (() => onSelect(unknown))}
        >
          평수를 잘 모르겠어요 <ActionIcon name="next" />
        </OptionButton>
      </div>
      <OptionButton
        variant="row"
        className="truck sg:justify-between sg:shadow-sm sg:py-4 sg:[@media(max-height:620px)]:py-2! sg:max-[359px]:px-2! sg:max-[359px]:gap-2!"
        data-key={onSelect ? undefined : 'size'}
        data-value={truck}
        onClick={onSelect && (() => onSelect(truck))}
        aria-pressed={estimate.size === truck}
      >
        <span className="sg:w-14 sg:max-[359px]:w-11 sg:shrink-0">{movingVan}</span>
        <span className="sg:grid sg:min-w-0 sg:flex-1 sg:gap-1 sg:break-keep">
          <span className="sg:text-[1.125rem] sg:leading-tight">용달 · 작은 짐</span>
          <small className="sg:text-note sg:font-normal sg:text-muted sg:leading-snug">가구·가전 몇 개만</small>
        </span>
        <span className="sg:flex sg:size-4 sg:shrink-0 sg:items-center sg:justify-center sg:text-muted sg:[&>svg]:size-full">
          <ActionIcon name="next" />
        </span>
      </OptionButton>
    </>
  );
}
export { HomeSizeChoices };
