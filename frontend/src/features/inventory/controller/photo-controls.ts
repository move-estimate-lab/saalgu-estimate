import type { PhotoSession } from '../photo-session';
import { toolsDialog } from '../../shell/workspace/tool-host';
import { renderContent } from '../../../shared/ui/root';
import { focusPoint } from '../../../shared/browser/focus';
import { inventoryMedia } from './presentation';
import { photoControls, photoTip } from '../ui/inventory';

export function renderPhotoControls(root: HTMLElement | null, session: PhotoSession, notifyEditor: () => void) {
  const controls = root?.querySelector<HTMLElement>('.photo-controls');
  if (!controls) return;
  const focused = controls.contains(document.activeElement);
  const action = root.querySelector<HTMLButtonElement>('.inventory-total .go');
  const actionFocused = action === document.activeElement;
  controls.setAttribute('aria-busy', String(!!session.workingPhoto));
  renderContent(controls, photoControls(root !== toolsDialog, inventoryMedia(root !== toolsDialog, session)));
  root.querySelector<HTMLElement>('.photo-access [role=status]').textContent = session.photoMessage;
  root.querySelector<HTMLElement>('.photo-tip').textContent = photoTip(
    inventoryMedia(root !== toolsDialog, session),
  );
  notifyEditor();
  if (action && actionFocused) focusPoint(root.querySelector<HTMLButtonElement>('.inventory-total .go'));
  if (focused)
    focusPoint(
      controls.querySelector('[data-tool=retryPhoto], [data-photo-input]') ||
        controls.querySelector('button') ||
        root.querySelector<HTMLElement>('.photo-access > summary'),
    );
}
