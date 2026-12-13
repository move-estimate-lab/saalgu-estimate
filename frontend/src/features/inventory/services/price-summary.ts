import { inventoryRecall } from '../../../entities/inventory/model/packing-check';
import { inventoryQuantity } from '../../../entities/inventory/model/quantity';
import { itemWork, band, homeCarry, needsHandlingQuote, loadInfo, unknown } from '@move-estimate-lab/quote-domain';
import { carryCostSummary } from '../../../entities/quote/model/charges';
import type { Preview } from '../../../entities/quote/contracts/preview';
import type { InventoryTarget } from '../../../entities/inventory/model/types';

type InventoryPreview = { target: InventoryTarget; quote: Preview; answering: boolean };

export function inventoryPriceSummary({ target, quote, answering }: InventoryPreview) {
  const items = target.inventory ?? [];
  const quantity = inventoryQuantity(items);
  let label = '예상 비용';
  if (quote.rangeOnly) label = '방식별 비교';
  else if (target.size === unknown && items.length)
    label = loadInfo(target).known ? quote.vehicle + ' 기준' : '규모 확인 전';
  else if (homeCarry(target)) label = carryCostSummary(target, quote).exclusion || label;

  let note = '';
  if (items.some(needsHandlingQuote)) note = '별도 견적 품목 제외';
  else if (items.some((item) => item.disassemble || item.install))
    note = '기사님 작업비 별도';
  else if (itemWork.labels(items, 'unconfirmed').label) note = '추가 작업비 미반영';
  else {
    if (answering) note = inventoryRecall(target);
    if (!note && !quote.rangeOnly && quantity) note = '짐 ' + quantity + '개';
  }
  return { label, rangeOnly: quote.rangeOnly, amount: quote.rangeOnly ? quantity + '개 선택' : band(quote), note };
}
