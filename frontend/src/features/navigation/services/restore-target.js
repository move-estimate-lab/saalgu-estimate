import { stageBefore, stopForStage } from '../model/stages';
export function returnContext(key, page, previous) {
  const returningFromSearch = previous.parentPageId === key && previous.lookup !== undefined;
  const returningToPlace =
    previous.parentPageId === key &&
    !previous.sheet &&
    !previous.edit &&
    stageBefore(page.s, previous.step) &&
    stopForStage(page.s) !== undefined;
  return { returningFromSearch, returningToPlace };
}

export function returnFocus({
  sheet,
  lookup,
  hasAddressTrigger,
  returningFromSearch,
  returningToPlace,
}) {
  if (sheet) return 'sheet';
  if (hasAddressTrigger && lookup !== undefined) return 'lookup';
  if (hasAddressTrigger && returningFromSearch) return 'address-trigger';
  return returningToPlace ? 'transport-or-trigger' : 'trigger';
}
