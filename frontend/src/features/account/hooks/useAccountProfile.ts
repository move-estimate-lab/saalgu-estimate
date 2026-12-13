import { useSyncExternalStore } from 'react';
import { currentProfile } from '../model/current-profile';
export function useAccountProfile() {
  return useSyncExternalStore(currentProfile.subscribe, currentProfile.read, () => null);
}
