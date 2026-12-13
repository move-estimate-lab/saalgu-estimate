import { itemCatalog, itemWork, vehicleOnly } from '@move-estimate-lab/quote-domain';
import type { InventoryItem, InventoryTarget } from './types';

export type WorkAnswer = 'self' | 'none' | 'unsure';
export type WorkChoice =
  | { task: 'disassembly'; answer: WorkAnswer | 'crew' }
  | { task: 'installation'; answer: 'crew' | 'none' | 'unsure' };

export function needsInstallationCheck(estimate: InventoryTarget) {
  if (vehicleOnly(estimate)) return false;
  return (
    estimate.inventory?.some((item) => {
      if (item.count <= 0 || itemWork.hasAnswer(item) || itemCatalog.describe(item.name)?.category !== '가전')
        return false;
      const work = itemCatalog.possibleWork(item);
      return work.canDisassemble || work.canInstall;
    }) ?? false
  );
}

export function workItems(items: readonly InventoryItem[] = []) {
  return items.filter((item) => {
    const capability = itemWork.capabilities(item);
    return capability.disassembly || capability.install;
  });
}

export function availableWork(estimate: InventoryTarget) {
  return vehicleOnly(estimate) ? [] : workItems(estimate.inventory);
}

export function unansweredWork(estimate: InventoryTarget) {
  return workQuestionItems(estimate).pending;
}

export function workQuestionItems(estimate: InventoryTarget, revisiting = false) {
  const eligible = availableWork(estimate);
  const pending = eligible.filter((item) => !itemWork.hasAnswer(item));
  const asking = pending.length > 0 && (!revisiting || pending.length === eligible.length);
  return { pending, asking, items: asking ? pending : eligible };
}

// Work choices never insert or remove rows. Filter on the committed list
// so a tap or a resumed edit cannot remove its own control from the panel.
export function workEditorRows({
  estimate,
  draft,
  revisiting = false,
}: {
  estimate: InventoryTarget;
  draft: InventoryItem[];
  revisiting?: boolean;
}) {
  const offered = new Set(workQuestionItems(estimate, revisiting).items);
  const original = estimate.inventory ?? [];
  return draft.filter((_, index) => offered.has(original[index]));
}

// Expand a previous whole-item reply only when one end is changed. The
// untouched end keeps its original answer, including an explicit "unsure".
export function setItemWork(item: InventoryItem, choice: WorkChoice) {
  const capability = itemWork.capabilities(item);
  if (choice.task === 'disassembly' ? !capability.disassembly : !capability.install) return;
  if (item.workStatus) {
    if (capability.disassembly) item.disassemblyStatus = item.workStatus;
    if (capability.install) item.installationStatus = item.workStatus;
    delete item.workStatus;
  }

  if (choice.task === 'disassembly') {
    delete item.disassemblyStatus;
    delete item.disassemble;
    delete item.selfDisassembly;
    if (choice.answer === 'crew') item.disassemble = true;
    else if (choice.answer === 'self') item.selfDisassembly = true;
    else item.disassemblyStatus = choice.answer;
  } else {
    delete item.installationStatus;
    delete item.install;
    if (choice.answer === 'crew') item.install = true;
    else item.installationStatus = choice.answer;
  }
}

export function answerRemainingWork(estimate: InventoryTarget, answer: WorkAnswer) {
  for (const item of unansweredWork(estimate)) {
    setItemWork(item, { task: 'disassembly', answer });
    if (answer !== 'self') setItemWork(item, { task: 'installation', answer });
  }
}
