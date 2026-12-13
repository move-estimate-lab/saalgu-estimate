import type { StopNumber } from '../entities/estimate/model/form';
import { clearAddressQuery } from '../entities/address/model/address-answer';
import { d } from '../features/estimate/model/draft';
import { pageHistory } from '../features/navigation/model/history-state';
import { rememberProgress } from './draft/progress';
import { saveSession } from './save-session';
import { chatEditReturn } from '../features/conversation/return-to-question';

function currentVisit() {
  return pageHistory.pages[pageHistory.id] ||= {};
}

export function rememberReply(field: 'chatStreet' | 'chatNote' | 'chatText', value: string) {
  currentVisit()[field] = value;
  // The OS can close a background mobile tab without a final pagehide.
  // Keep text in the local resume position, out of the estimate sent for pricing.
  rememberProgress();
  saveSession();
}

export function rememberStreetDraft(index: StopNumber, value: string) {
  // Typing or clearing the reply supersedes only this stop's cancelled lookup.
  clearAddressQuery(d, index);
  rememberReply('chatStreet', value);
}

export function rememberReturn(trigger: HTMLButtonElement) {
  currentVisit().chatReturn = chatEditReturn(trigger);
}
