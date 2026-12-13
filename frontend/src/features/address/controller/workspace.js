import { createAddressPageActions } from '../page-actions';
import { createStopInput } from '../form';
import { createAddressPageController } from '../page-controller';
import { createPostalLookup } from './postal-lookup';

export function createAddressWorkspace({
  currentChatTurn,
  alignDock,
  revealInput,
  getPageEstimate,
  push,
  back,
  snapshot,
  saveSession,
  save,
  draw,
  advance,
  startEdit,
  doneEdit,
  openSheet,
  afterVanAddress,
  refreshPreview,
  routeMaps,
}) {
  const page = createAddressPageController({ currentChatTurn, alignDock, revealInput, getPageEstimate, save, push, back, draw });
  const lookup = createPostalLookup({
    getPageEstimate,
    push,
    back,
    snapshot,
    saveSession,
    save,
    draw,
    doneEdit,
    revealAddressStep: page.revealAddressStep,
    chooseAddress: page.chooseAddress,
    });
  const actions = createAddressPageActions({
    currentChatTurn,
    getPageEstimate,
    startEdit,
    doneEdit,
    push,
    back,
    draw,
    save,
    afterVanAddress,
    advance,
    openSheet,
    page,
    lookup,
    routeMaps,
    onDistanceChanged() {
      refreshPreview();
      save();
    },
  });
  return {
    actions,
    applyStopInput: createStopInput({
      getPageEstimate,
      refreshCurrentAddress: page.refreshCurrentAddress,
      refreshPreview,
      save,
    }),
    enterFloor: page.enterFloor,
    changePendingArea: page.changePendingArea,
    showAddressResults: lookup.showAddressResults,
    dismissAddressResults: lookup.dismissAddressResults,
    listen: lookup.listenForAddressLookup,
  };
}
