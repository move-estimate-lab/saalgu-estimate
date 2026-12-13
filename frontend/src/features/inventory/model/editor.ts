import type { InventoryReplyTurn } from '../../../entities/inventory/model/turns';
import { createPhotoSession, releasePhotoSession, type PhotoSession } from '../photo-session';
import { writeInventoryAnswer } from '../services/estimate-target';
import { inventoryQuantity } from '../../../entities/inventory/model/quantity';
import { createPackingDraft } from './packing-draft';
import { createDraftChanges } from '../../../shared/model/draft-changes';
import { truck } from '@move-estimate-lab/quote-domain';
import type { InventoryItem, InventoryTarget } from '../../../entities/inventory/model/types';

interface InventoryState {
  itemDraft: InventoryItem[];
  cargoDraft: string;
}

export type WorkPosition = { row: number; inset: number; visited: boolean; choice?: string };
export type WorkVisit = {
  initial?: WorkPosition;
  onPause(position: WorkPosition): void;
};
export type PendingInventory = InventoryState & {
  turn: InventoryReplyTurn;
  workPosition?: WorkPosition;
};

interface InventorySource {
  target: InventoryTarget;
  pending?: InventoryState;
  attachments: PhotoSession;
  mirror?: InventoryTarget;
}

// A panel belongs to its opener, even when the browser moves during a
// selection or a photo analysis. The page, callback and staff documents do
// not share mutable rows or consent with an unconfirmed editor.
export function createInventoryDraft({ target, pending, attachments, mirror }: InventorySource) {
  const state: InventoryState = {
    itemDraft: structuredClone(pending?.itemDraft ?? target.inventory ?? []),
    cargoDraft: pending?.cargoDraft ?? target.cargo ?? '',
  };
  const photos = createPhotoSession();
  photos.pictures = attachments.pictures.slice();
  photos.attachPictures = attachments.attachPictures;
  const packing = createPackingDraft(target, state.itemDraft);
  const changes = createDraftChanges();
  let active = true;
  let syncItems = false;
  function input(valid: boolean) {
    return {
      valid,
      quantity: inventoryQuantity(state.itemDraft),
      hasMemo: Boolean(state.cargoDraft.trim()),
      working: Boolean(photos.workingPhoto),
    };
  }
  let snapshot = input(true);
  function changed(valid = snapshot.valid) {
    if (!active) return;
    snapshot = input(valid);
    changes.publish();
  }
  function applyTo(destination: InventoryTarget, items: InventoryItem[]) {
    writeInventoryAnswer(destination, { items, packing: packing.read(), memo: state.cargoDraft });
  }
  return {
    target,
    photos,
    packing,
    state,
    get syncItems() {
      return syncItems;
    },
    setSync(checked: boolean) {
      syncItems = Boolean(mirror && checked);
    },
    get syncCargo() {
      return target.size === truck && mirror?.size === truck;
    },
    read: () => snapshot,
    subscribe: changes.subscribe,
    changed,
    rowsChanged(valid: boolean) {
      if (!active) return;
      packing.itemsChanged(state.itemDraft);
      changed(valid);
    },
    editMemo(value: string) {
      state.cargoDraft = value;
      changed();
    },
    preview(basis: InventoryTarget = target) {
      const candidate = { ...basis };
      applyTo(candidate, state.itemDraft);
      return candidate;
    },
    commit() {
      if (!active || !snapshot.valid || photos.workingPhoto) return false;
      applyTo(target, structuredClone(state.itemDraft));
      if (syncItems && mirror && mirror !== target) applyTo(mirror, structuredClone(state.itemDraft));
      attachments.pictures = photos.pictures.slice();
      attachments.attachPictures = photos.attachPictures && photos.pictures.length > 0;
      active = false;
      return true;
    },
    dispose() {
      active = false;
      releasePhotoSession(photos);
    },
  };
}

export type InventoryDraft = ReturnType<typeof createInventoryDraft>;
