import { toolFrameClass } from '../../../shared/ui/panel-style';
export let toolsDialog: HTMLDialogElement & {
  returnTo?: HTMLElement;
  returnSelector?: string;
  returnTop?: number;
};
export function mountToolHost() {
  toolsDialog = document.createElement('dialog');
  toolsDialog.id = 'quoteTools';
  toolsDialog.className = toolFrameClass;
  toolsDialog.setAttribute('aria-labelledby', 'quoteToolsTitle');
  document.body.append(toolsDialog);
}
