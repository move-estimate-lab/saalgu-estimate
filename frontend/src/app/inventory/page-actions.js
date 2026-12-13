import { inventoryTurns } from '../../entities/inventory/model/turns';
import { answerRemainingWork } from '../../entities/inventory/model/handling';
import { answerBoxCount, deferInventory, writePackingAnswer } from '../../entities/inventory/model/packing-check';
import { d } from '../../features/estimate/model/draft';
import { openInventoryTurn, openTools } from '../tool-panels';
import { editInventoryAnswer } from '../review-answer';
import { continueCargo } from './continue-cargo';

const openEditor = Object.fromEntries(
  Object.entries(inventoryTurns).map(([turn, visit]) => [visit.command, () => openInventoryTurn(turn)]),
);

export function createInventoryActions({ validCounts, advance, openSheet }) {
  function accept(button) {
    if (!validCounts()) return false;
    if (button.hasAttribute('data-defer-items')) deferInventory(d);
    return true;
  }
  function finishWork(answer) {
    if (answer) answerRemainingWork(d, answer);
    return continueCargo(advance, inventoryTurns.itemWork.reply);
  }
  return {
    accept,
    actions: {
      ...openEditor,
      prepareWork: () => finishWork('self'),
      noWork: () => finishWork('none'),
      deferWork: () => finishWork('unsure'),
      keepWork: () => finishWork(),
      chatItems: () => openTools('inventory'),
      largeItems: () => editInventoryAnswer('largeItems'),
      countLoose: () => openSheet('looseBreakdown'),
      looseItems: () =>
        d.looseBreakdown
          ? openSheet('looseBreakdown')
          : editInventoryAnswer(d.looseItemStatus === '있어요' ? 'looseBoxes' : 'looseItems'),
      confirmChatItems() {
        if (!validCounts()) return;
        if (!d.inventory?.length) writePackingAnswer(d, 'largeItemStatus', '목록이 전부예요');
        return continueCargo(advance);
      },
      answerPackingTurn({ button, value }) {
        const field = button.dataset.packingField;
        if (field === 'looseItemStatus' && value === '있어요') answerBoxCount(d);
        else writePackingAnswer(d, field, value);
        if (field === 'largeItemStatus') return continueCargo(advance);
        return advance();
      },
      finishPackingInventory: ({ button }) => {
        if (accept(button)) advance();
      },
    },
  };
}
