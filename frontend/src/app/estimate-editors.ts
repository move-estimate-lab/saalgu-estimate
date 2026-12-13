import { currentChatTurn } from './navigation/current-conversation';
import { alignDock } from './navigation/dock';
import { revealInput } from './navigation/contact-focus';
import { routeMaps } from './route-maps';
import { createAddressWorkspace } from '../features/address/controller/workspace';
import { createInventoryWorkspace } from './inventory/workspace';
import { d } from '../features/estimate/model/draft';
import { advance } from './advance';
import { draw } from './render';
import { restore } from './restore-history';
import { push, back, startEdit, doneEdit } from './page-history';
import { openSheet, renderSheet } from './page-sheets';
import { openTools, closeTools, leaveTools } from './tool-panels';
import { selectControl } from './forms/choice-dialog';
import { save } from './persist-estimate';
import { saveSession } from './save-session';
import { snapshot } from './capture-page';
import { afterVanAddress } from './plan/van-flow';
import { refreshPreview } from '../features/consultation/refresh';

export function createEstimateEditors() {
  const next = () => advance(address.enterFloor);
  const address = createAddressWorkspace({
    currentChatTurn,
    alignDock,
    revealInput,
    getPageEstimate: () => d,
    push,
    back,
    snapshot,
    saveSession,
    save,
    draw,
    advance: next,
    startEdit,
    doneEdit,
    openSheet,
    afterVanAddress,
    refreshPreview,
    routeMaps,
  });
  const inventory = createInventoryWorkspace({
    advance: next,
    getPageEstimate: () => d,
    save,
    draw,
    closeTools,
    leaveTools,
    openTools,
    refreshPreview,
    pickItem: (button, name, onSelect) => selectControl.pickItem(button, name, onSelect),
  });
  return {
    address,
    inventory,
    advance: next,
    openSheet,
    renderSheet,
    restore: (key: string) =>
      restore(key, { showAddressResults: address.showAddressResults, dismissAddressResults: address.dismissAddressResults, renderSheet }),
  };
}
