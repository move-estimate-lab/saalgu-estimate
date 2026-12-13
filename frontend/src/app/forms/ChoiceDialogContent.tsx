import { panelDialogClass } from '../../shared/ui/panel-style';
import { ActionIcon } from '../../shared/ui/ActionIcon';
import { TextInput } from '../../shared/ui/TextInput';
import { Button } from '../../shared/ui/Button';
import { ChoiceButton } from '../../shared/ui/ChoiceButton';
import type { OptionRow } from '../../shared/select/services/options';
import { LiveRegion } from '../../shared/ui/LiveRegion';
import { itemQuantity } from '../../entities/inventory/model/quantity';

import { QuantityControl } from '../../shared/ui/QuantityControl';

// Native dialogs attach to document.body so nested staff and customer panels share a top layer.
export const choiceDialogLayout = [
  panelDialogClass,
  'sg:group/chooser sg:inset-0 sg:min-h-0 sg:[--panel-width:440px] sg:max-h-[min(74dvh,620px)] sg:px-4 sg:pt-0 sg:pb-[max(12px,env(safe-area-inset-bottom))]',
  'sg:[&.inventory-choice]:[--choice-room:calc(100dvh_-_var(--viewport-inset,0px)_-_8px)] sg:[&.inventory-choice]:bottom-[var(--viewport-inset,0px)]',
  'sg:[&.inventory-choice]:h-[min(510px,var(--choice-room))] sg:[&.inventory-choice]:max-h-[var(--choice-room)] sg:data-[kind-only=short]:h-[min(22rem,var(--choice-room))]! sg:data-[kind-only=medium]:h-[min(27rem,var(--choice-room))]!',
].join(' ');

export function ChoiceDialogContent() {
  return (
    <>
      <div className="choice-heading sg:flex sg:shrink-0 sg:items-center sg:gap-[6px] sg:pt-3 sg:pb-2">
        <Button
          className="sg:[&>svg]:size-5 sg:[&[hidden]]:hidden"
          variant="secondary"
          size="icon"
          type="button"
          data-choice-back=""
          aria-label="종류 목록으로"
        >
          <ActionIcon name="back" />
        </Button>
        <small
          className="choice-step sg:flex-none sg:text-note sg:text-muted sg:tabular-nums"
          hidden={true}
        />
        <h2
          id="choiceTitle"
          className="sg:m-0 sg:min-w-0 sg:flex-1 sg:text-[19px] sg:font-[620] sg:[overflow-wrap:anywhere]"
        />
        <Button
          className="sg:[&>svg]:size-5"
          type="button"
          variant="secondary"
          size="icon"
          data-choice-close=""
          aria-label="닫기"
        >
          <ActionIcon name="close" />
        </Button>
      </div>
      <p hidden data-item-tip="" className="sg:mt-0 sg:mb-2 sg:break-keep sg:text-note sg:leading-snug sg:text-muted sg:[@media(max-height:500px)]:not-[hidden]:text-[13px]" />
      <div className="choice-search sg:flex-none sg:pb-2">
        <TextInput
          type="search"
          aria-label="선택지 검색"
          placeholder="이름이나 규격 검색"
          autoComplete="off"
        />
      </div>
      <LiveRegion>
        <div
          className={[
            'choice-options sg:min-h-0 sg:max-h-[min(16rem,48dvh)] sg:overflow-y-auto sg:overscroll-contain sg:p-[2px] sg:[overflow-anchor:none] sg:[scrollbar-width:thin]',
            'sg:group-[.inventory-choice]/chooser:flex-1 sg:group-[.inventory-choice]/chooser:max-h-none sg:group-[.inventory-choice]/chooser:[scrollbar-gutter:stable]',
            'sg:[@media(pointer:fine)]:group-[.inventory-choice]/chooser:overflow-y-scroll',
            'sg:[&.with-sizes]:grid sg:[&.with-sizes]:grid-cols-2 sg:[&.with-sizes]:content-start sg:[&.with-sizes]:gap-x-2 sg:[&.with-sizes]:gap-y-1 sg:[&.with-sizes>p]:col-span-full',
          ].join(' ')}
        />
      </LiveRegion>
      <div
        className="choice-apply sg:grid sg:flex-none sg:gap-2 sg:border-t sg:border-divider sg:pt-[10px] sg:[&[hidden]]:hidden"
        hidden={true}
      >
        <small role="status" className="sg:text-note sg:text-muted sg:[overflow-wrap:anywhere]" />
        <div
          className="choice-quantity sg:flex sg:items-center sg:justify-between sg:gap-2 sg:[&[hidden]]:hidden"
          hidden={true}
        >
          <label htmlFor="choiceCount" className="sg:m-0 sg:font-action sg:text-ink">
            수량
          </label>
          <QuantityControl label="수량 조절">
            <QuantityControl.Button data-delta="-1" aria-label="수량 줄이기">
              −
            </QuantityControl.Button>
            <QuantityControl.Input
              id="choiceCount"
              aria-describedby="choiceCountHint"
              min={itemQuantity.min}
              max={itemQuantity.max}
              required={true}
              defaultValue="1"
            />
            <QuantityControl.Button data-delta="1" aria-label="수량 늘리기">
              +
            </QuantityControl.Button>
            <QuantityControl.Issue id="choiceCountHint" />
          </QuantityControl>
        </div>
        <Button variant="primary" type="button" className="go sg:m-0 sg:w-full" />
      </div>
    </>
  );
}

type ChoiceOption = OptionRow & {
  immediate?: boolean;
  key?: string;
  step?: number;
  customName?: string;
  specification?: string;
};

export function choiceButton(option: ChoiceOption) {
  const hintId = option.help ? 'choice-help-' + (option.group ? encodeURIComponent(option.group) : option.index) : undefined;
  const key = option.key ?? option.specification ?? option.group ?? option.index ?? option.label;
  return (
    <ChoiceButton
      key={key}
      tile={option.kind === 'size-choice'}
      aria-label={option.label}
      aria-current={option.selected || undefined}
      aria-describedby={hintId}
      className={[
        option.kind,
        option.selected
          ? "sg:after:content-['✓']"
          : option.kind === 'choice-group' && !option.immediate
            ? "sg:after:text-muted sg:after:content-['›']"
            : '',
      ]
        .filter(Boolean)
        .join(' ')}
      data-index={option.index}
      data-group={option.group}
      data-step-option={option.step}
      data-specification={option.specification}
      data-custom-name={option.customName}
    >
      {option.help ? (
        <span className={option.group
          ? 'choice-copy sg:grid sg:min-w-0 sg:grid-cols-[4.25rem_minmax(0,1fr)] sg:items-center sg:gap-2 sg:text-start sg:font-action'
          : 'choice-copy sg:grid sg:gap-[3px] sg:text-start'}>
          {option.label}
          <small id={hintId} className={option.group
            ? 'sg:break-keep sg:text-[13px] sg:font-normal sg:text-muted'
            : 'sg:font-action sg:text-note sg:text-muted'}>
            {option.help}
          </small>
        </span>
      ) : (
        option.label
      )}
    </ChoiceButton>
  );
}
