import { customerPhotos } from '../inventory/customer-photos';
import { samePlanConditions } from './services/saved-plan-key';
import { recentStorage } from './recent-storage';
import { deviceDraft } from './adapter/device-draft';
import { localPlan } from './adapter/portable';
import { committed, d } from '../estimate/model/draft';
import { draftResume } from './resume-state';
import { pageHistory } from '../navigation/model/history-state';

export function recentDraft() {
  const last = recentStorage.read();
  if (!committed.size) return last?.data?.size ? { data: deviceDraft.answers(last), position: last } : null;
  const position = draftResume.position || (hasRecentConditions(committed, last) ? last : {});
  return { data: committed, position };
}

function hasRecentConditions(value, last = recentStorage.read()) {
  if (!last?.data) return false;
  const saved = {
    ...last.data,
  };
  delete saved.addressDraft;
  return samePlanConditions(saved, localPlan(value));
}

// A newer draft may have been written by another tab. Only retire the
// current answers after their snapshot was saved successfully.
export function retireRecentDraft(estimate) {
  const snapshot = recentStorage.owned(pageHistory.run);
  if (snapshot && hasRecentConditions(estimate, snapshot)) recentStorage.clear(snapshot);
}

function hasPrivateDraft() {
  return !!(
    d.name ||
    d.phone ||
    committed.name ||
    committed.phone ||
    customerPhotos.hasPictures ||
    d.demoVerified ||
    Object.values(d.consents || {}).some(Boolean)
  );
}

export { hasRecentConditions, hasPrivateDraft };
