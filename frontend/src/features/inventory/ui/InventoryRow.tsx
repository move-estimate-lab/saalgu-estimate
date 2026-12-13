import { useId } from 'react';
import { quantityFeedback } from '../controller/quantity-feedback';
import { estimateLimits } from '@move-estimate-lab/quote-domain/estimate-record';
import { TextInput } from '../../../shared/ui/TextInput';
import { Button } from '../../../shared/ui/Button';
import { QuantityControl } from '../../../shared/ui/QuantityControl';
import { LiveRegion } from '../../../shared/ui/LiveRegion.tsx';
import { itemQuantity } from '../../../entities/inventory/model/quantity';
import { catalogTypeField, catalogWorkFields } from './inventory-fields';

import type { InventoryItem } from '../../../entities/inventory/model/types';

interface InventoryPosition {
  item: InventoryItem;
  index: number;
}
function QuantityStepper({ item, index, descriptionId }: InventoryPosition & { descriptionId: string }) {
  return (
    <QuantityControl label={item.name + ' 수량 조절'}>
      <QuantityControl.Button data-tool="minus" data-value={index} aria-label={item.name + ' 줄이기'}>
        −
      </QuantityControl.Button>
      <QuantityControl.Input
        className="item-count"
        aria-describedby={descriptionId}
        onBlur={event => quantityFeedback.confirm(event.currentTarget)}
        onInvalid={event => {
          event.preventDefault();
          quantityFeedback.confirm(event.currentTarget);
          event.currentTarget.focus();
        }}
        required
        min={itemQuantity.min}
        max={itemQuantity.max}
        data-count-index={index}
        aria-label={item.name + ' 수량'}
        defaultValue={item.count}
      />
      <QuantityControl.Button data-tool="plus" data-value={index} aria-label={item.name + ' 늘리기'}>
        +
      </QuantityControl.Button>
      <QuantityControl.Issue id={descriptionId} />
    </QuantityControl>
  );
}

export function InventoryRow({ item, index }: InventoryPosition) {
  const issueId = useId();
  const typeField = catalogTypeField(item, index);
  return (
    <>
      <div tabIndex={-1} className="item-row sg:focus:outline-none sg:forced-colors:focus:outline-auto sg:rounded-[8px] sg:grid sg:grid-cols-[minmax(0,1fr)_auto_minmax(44px,max-content)] sg:items-center sg:gap-[6px] sg:max-[360px]:gap-x-0.5 sg:relative sg:before:absolute sg:before:inset-x-0 sg:before:top-0 sg:before:border-t sg:before:border-divider sg:before:pointer-events-none sg:py-2 sg:scroll-mt-16">
        <div className="sg:min-w-0 sg:text-start sg:break-keep sg:max-[400px]:has-[[data-item-description]]:col-span-full">
          {item.name === '기타' ? (
            <TextInput
              aria-label="직접 입력한 짐 이름"
              maxLength={estimateLimits.inventory.detail}
              data-item-description={index}
              placeholder="짐 이름 입력"
              defaultValue={item.description || ''}
            />
          ) : typeField ? (
            <label className="appliance-type sg:m-0 sg:block sg:min-w-0 sg:p-0 sg:[&:has(saalgu-select)>span]:hidden">
              {typeField}
            </label>
          ) : (
            <b>{item.name}</b>
          )}
          {item.source?.startsWith('사진') && (
            <small className="sg:mt-[2px] sg:block sg:text-[13px] sg:text-muted">사진에서 찾음</small>
          )}
        </div>
        {item.name === '기타' && <small className="sg:text-note sg:text-muted sg:min-[400px]:order-last sg:min-[400px]:col-span-full">별도 견적</small>}
        <QuantityStepper item={item} index={index} descriptionId={issueId} />
        <Button
          variant="text"
          type="button"
          data-tool="deleteItem"
          data-value={index}
          className="text-action sg:whitespace-nowrap sg:px-1!"
        >
          <span className="sr">{item.name} </span>삭제
        </Button>
      </div>
      {/* The row owns its current position even after editing the work area and removing a preceding item. */}
      <div className="sg:scroll-mt-16" data-work-slot={index}>
        <LiveRegion>
          <div data-work-options="">{catalogWorkFields(item)}</div>
        </LiveRegion>
      </div>
    </>
  );
}
