import { save } from './persist-estimate';
import { alignDock } from './navigation/dock';
import { draw, bindFloorPage, bindPlanSelection } from './render';
import { contactEditor } from './forms/contact-editor';
import { applyEntryContact } from '../features/contact/services/entry-contact';
import { questionFlow } from '../features/navigation/model/question-flow';
import { entryAccount } from './account-login';
import { currentProfile } from '../features/account/model/current-profile';
import { createEstimateEditors } from './estimate-editors';
import { revealInput } from './navigation/contact-focus';
import '../styles/index.css';
import '../shared/ui/tailwind.css';
import { mountShell } from '../features/shell/workspace/host-elements';
import { observePanelTransitions } from '../shared/panels/panel-transition';
import { listenForContactChanges } from '../features/contact/controller/verification';
import { listenForFieldFeedback } from './forms/validation';
import { prepareLibrary } from '../features/library/model/share-environment';
import { prepareStaffWorkspace } from './workspace-entry';
import { initializeToolPanels } from './tool-panels';
import { initializeQuotePreview } from '../features/quote/controller/retry';
import { initializeDistanceForm } from '../features/distance/form';
import { initializePanelFormEvents } from './panel-form-events';
import { initializeTools } from './tools-ui';
import { prepareOptionLists } from '../shared/select/scrolling-options';
import { observeNavigation } from './navigation/viewport';
import { initializeDisclosureAccordion } from '../shared/disclosure/accordion';
import { initializeEstimateSession } from './estimate-session';
import { initializePageHistory } from './restore-history';
import {
  cancelReveal,
  visibleBounds,
  reduceMotion,
  initializeReadingPosition,
} from '../features/shell/controller/reading-position';
import { initializePageSheets } from './page-sheets';
import { listenForFormInput } from './form-events';
import { initializeFlow } from './flow';
import { openInitialScreen } from './start';
import { mountChoiceDialog } from './forms/choice-dialog';

mountShell();
const editors = createEstimateEditors();
bindFloorPage({
  onChange() { alignDock(); save(); },
  onConfirm(stopIndex) { editors.address.actions.showCarry({stopIndex}); },
});
observePanelTransitions();
listenForContactChanges();
listenForFieldFeedback();
prepareLibrary(location.hostname);
prepareStaffWorkspace();
initializeToolPanels();
initializeQuotePreview();
initializeDistanceForm();
initializePanelFormEvents();
initializeTools({
  inventory: editors.inventory,
  address: editors.address,
  openSheet: editors.openSheet,
  refreshContact() {
    if (document.querySelector('#app [data-person]')) draw(false);
  },
});
prepareOptionLists();
observeNavigation();
initializeDisclosureAccordion({
  cancelReveal,
  visibleBounds,
  prefersReducedMotion: () => reduceMotion.matches,
});
initializeEstimateSession();
initializePageHistory(editors.restore);
initializeReadingPosition(revealInput);
initializePageSheets();
editors.address.listen();
editors.inventory.listen();
listenForFormInput(editors.address);
bindPlanSelection(initializeFlow({
  addressActions: editors.address.actions,
  validCounts: editors.inventory.validCounts,
  advance: editors.advance,
  openSheet: editors.openSheet,
  renderSheet: editors.renderSheet,
}));
void currentProfile.restore(entryAccount.restore).then(() => {
  const editor = contactEditor();
  if (!editor.root?.querySelector('[data-person]')) return;
  if (!applyEntryContact(editor.data, currentProfile.read())) return;
  if (questionFlow.sheet === 'call') editors.renderSheet('call');
  else draw(false);
});
openInitialScreen(editors);
mountChoiceDialog(editors.inventory.validCounts);
