import { customerPhotoSession } from '../customer-photos';
import { releasePhotoSession, type PhotoSession } from '../photo-session';

export function clearPhotos(session: PhotoSession = customerPhotoSession) {
  releasePhotoSession(session);
}

// Files follow a draft only while this tab is alive. Never put image data in
// the history record, local quote archive, or session storage.
const attachments = new WeakMap<object, Pick<PhotoSession, 'pictures' | 'attachPictures'>>();

export function rememberPhotos(owner: object, session: PhotoSession = customerPhotoSession) {
  if (!session.pictures.length) return;
  attachments.set(owner, { pictures: session.pictures.slice(), attachPictures: session.attachPictures });
}

export function restorePhotos(owner: object, session: PhotoSession = customerPhotoSession) {
  clearPhotos(session);
  const previous = attachments.get(owner);
  if (!previous) return;
  attachments.delete(owner);
  session.pictures = previous.pictures;
  session.attachPictures = previous.attachPictures;
}
