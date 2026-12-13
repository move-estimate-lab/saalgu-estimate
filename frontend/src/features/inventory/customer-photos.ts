import { createPhotoSession } from './photo-session';

// Shared across the customer's estimate. Staff panels own a separate photo session.
export const customerPhotoSession = createPhotoSession();

export const customerPhotos = {
  get analyzing() { return customerPhotoSession.workingPhoto !== null; },
  get hasPictures() { return customerPhotoSession.pictures.length > 0; },
  attachments() { return customerPhotoSession.pictures.slice(); },
};
