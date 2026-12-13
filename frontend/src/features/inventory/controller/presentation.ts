import { customerPhotoSession } from '../customer-photos';
import type { PhotoSession } from '../photo-session';
import { toolsDialog } from '../../shell/workspace/tool-host';

export function inventoryMedia(inline = false, session: PhotoSession = customerPhotoSession) {
  const root = inline ? document.querySelector('.cargo-picker') : toolsDialog;
  return {
    pictures: session.pictures,
    canAttach: !inline || session === customerPhotoSession,
    message: session.photoMessage,
    working: !!session.workingPhoto,
    retry: !!session.retryFile,
    expanded: !!(
      session.workingPhoto ||
      session.photoMessage ||
      session.pictures.length ||
      root?.querySelector('.photo-access[open]')
    ),
  };
}
