import { rowQuantity } from './row-quantity';
import { commitNativeOption } from '../../../shared/select/commit';

type ItemChoice = {
  index?: number;
  sizeOnly?: string;
  sizeUnspecified?: boolean;
  customName?: string;
  detail?: unknown;
};

export function commitInventoryChoice(select: HTMLSelectElement, choice: ItemChoice, count: number) {
  const { index, detail, customName, sizeOnly, sizeUnspecified } = choice;
  if (index === undefined) return;
  if (select.hasAttribute('data-cargo-family')) {
    select.dispatchEvent(new CustomEvent('cargo-picked', {
      bubbles: true, detail: { family: select.options[index].value, answer: detail, customName, count },
    }));
    return;
  }
  const firstUnknown = !select.hasAttribute('data-spec-unknown') && !select.options[index].value;
  const sizeChanged = (select.dataset.sizeOnly || '') !== (sizeOnly || '') ||
    select.hasAttribute('data-size-unspecified') !== Boolean(sizeUnspecified);
  select.toggleAttribute('data-size-unspecified', Boolean(sizeUnspecified));
  if (sizeOnly) select.dataset.sizeOnly = sizeOnly;
  else delete select.dataset.sizeOnly;
  const field = rowQuantity(select);
  const countChanged = field !== null && field.valueAsNumber !== count;
  if (field && countChanged) {
    field.value = String(count);
    field.setCustomValidity('');
  }
  commitNativeOption(select, index, firstUnknown || sizeChanged || countChanged);
}
