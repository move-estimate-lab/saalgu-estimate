// One customer's attachments or one open staff editor owns a session, including its pending job.
export interface PhotoSession {
  pictures: string[];
  attachPictures: boolean;
  photoMessage: string;
  workingPhoto: AbortController | null;
  retryFile: File | null;
}

export function createPhotoSession(): PhotoSession {
  return {
    pictures: [],
    attachPictures: false,
    photoMessage: '',
    workingPhoto: null,
    retryFile: null,
  };
}

export function beginPhoto(session: PhotoSession, file: File) {
  if (!file || session.workingPhoto) return null;
  session.retryFile = null;
  session.workingPhoto = new AbortController();
  return session.workingPhoto;
}

export function finishPhoto(session: PhotoSession, task: AbortController, retry: File | null) {
  if (session.workingPhoto !== task) return false;
  session.workingPhoto = null;
  session.retryFile = retry;
  return true;
}

export function cancelPhotoAnalysis(session: PhotoSession) {
  session.workingPhoto?.abort();
  session.workingPhoto = null;
  session.retryFile = null;
}

export function releasePhotoSession(session: PhotoSession) {
  cancelPhotoAnalysis(session);
  session.pictures = [];
  session.attachPictures = false;
  session.photoMessage = '';
}
