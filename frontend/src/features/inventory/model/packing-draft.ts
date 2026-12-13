import type { LooseBreakdown } from '@move-estimate-lab/quote-domain/estimate-record';
import { recordBreakdown } from '../../../entities/inventory/model/loose-items';
import {
  isHouseholdPacking,
  nextPackingQuestion,
  largeItemAnswers,
  looseItemAnswers,
  writePackingAnswer,
  answerBoxCount,
  type PackingAnswerField,
} from '../../../entities/inventory/model/packing-check';
import type { InventoryItem, InventoryTarget } from '../../../entities/inventory/model/types';

export function createPackingDraft(target: InventoryTarget, items: InventoryItem[]) {
  let snapshot: InventoryTarget = {
    size: target.size,
    type: target.type,
    storagePacking: target.storagePacking,
    largeItemStatus: target.largeItemStatus,
    looseItemStatus: target.looseItemStatus,
    looseBoxCount: target.looseBoxCount,
    looseBreakdown: structuredClone(target.looseBreakdown),
    inventory: items,
  };
  let reminder: PackingAnswerField | null = null;
  let offeredLarge = false;
  const listeners = new Set<() => void>();

  function publish(next: InventoryTarget) {
    snapshot = next;
    for (const notify of listeners) notify();
  }

  return {
    read: () => snapshot,
    subscribe(notify: () => void) {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    itemsChanged(items: InventoryItem[]) {
      if (isHouseholdPacking(snapshot)) publish({ ...snapshot, inventory: items });
    },
    answer(field: PackingAnswerField, value: string) {
      const next = { ...snapshot };
      writePackingAnswer(next, field, value);
      publish(next);
    },
    setBreakdown(detail: LooseBreakdown) {
      const next = { ...snapshot };
      recordBreakdown(next, detail);
      publish(next);
    },
    setBoxCount(count?: number) {
      const next = { ...snapshot };
      answerBoxCount(next, count);
      publish(next);
    },
    question: () => reminder,
    resumeEditing() {
      if (!reminder) return;
      reminder = null;
      publish(snapshot);
    },
    // A blank save opens the next unanswered question; an answer belongs only to the step that displayed it.
    advanceSave(field?: string, answer?: string) {
      if (reminder) {
        const choices: readonly string[] = reminder === 'largeItemStatus' ? largeItemAnswers : looseItemAnswers;
        if (field !== reminder || !answer || !choices.includes(answer)) return true;
        const next = { ...snapshot };
        writePackingAnswer(next, reminder, answer);
        snapshot = next;
      }
      reminder = nextPackingQuestion(snapshot, { offeredLarge });
      if (reminder === 'largeItemStatus') offeredLarge = true;
      publish(snapshot);
      return reminder !== null;
    },
  };
}

export type PackingDraft = ReturnType<typeof createPackingDraft>;
