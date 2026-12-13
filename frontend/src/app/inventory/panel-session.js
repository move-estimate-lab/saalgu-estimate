import { inventoryTurn } from '../../entities/inventory/model/turns';
import { draftResume } from '../../features/draft/resume-state';
import { recentStorage } from '../../features/draft/recent-storage';
import { pageHistory } from '../../features/navigation/model/history-state';
import { toolPanelsState } from '../../features/navigation/model/tool-session';
import { createInventoryDraft } from '../../features/inventory/model/editor';
import { customerPhotoSession } from '../../features/inventory/customer-photos';
import { saveSession } from '../save-session';

let unsubscribe;
/** @type {import('../../features/inventory/model/editor').InventoryDraft | undefined} */
let current;
/** @type {import('../../features/inventory/model/editor').WorkVisit | undefined} */
let workVisit;

// A pending reply is device-only. It never enters the committed estimate,
// comparison, staff handoff or price on the page behind the dialog.
function remember(pendingItems) {
  const position = draftResume.position;
  if (!position) return;
  draftResume.position = { ...position, pendingItems };
  recentStorage.savePendingItems(pageHistory.run, pendingItems);
  saveSession();
}

export const inventoryPanel = {
  get current() {
    return current;
  },
  get workVisit() {
    return workVisit;
  },
  enter({ target, resumed, mirror }) {
    workVisit = undefined;
    unsubscribe?.();
    unsubscribe = undefined;
    const turn = toolPanelsState.inventoryTurn;
    const visit = inventoryTurn(turn);
    const pending =
      visit?.reply && resumed?.turn === turn && Array.isArray(resumed.itemDraft) ? resumed : undefined;
    current?.dispose();
    const draft = createInventoryDraft({ target, pending, mirror, attachments: customerPhotoSession });
    current = draft;
    if (!visit?.reply) return;
    let workPosition = pending?.workPosition;
    const capture = () => {
      if (current !== draft || !draft.read().valid) return;
      remember({ turn, ...structuredClone(draft.state), workPosition });
    };
    if (visit.editor === 'work') {
      workVisit = {
        initial: workPosition,
        onPause(next) {
          if (workVisit !== this) return;
          if (
            workPosition?.row === next.row &&
            workPosition.inset === next.inset &&
            workPosition.visited === next.visited &&
            workPosition.choice === next.choice
          )
            return;
          workPosition = next;
          capture();
        },
      };
    }
    unsubscribe = draft.subscribe(capture);
    if (pending) capture();
  },
  leave() {
    workVisit = undefined;
    if (unsubscribe) {
      unsubscribe();
      unsubscribe = undefined;
      remember(undefined);
    }
    current?.dispose();
    current = undefined;
    document.querySelectorAll('[data-photo-consent]').forEach((el) => {
      el.checked = customerPhotoSession.attachPictures;
    });
  },
};
