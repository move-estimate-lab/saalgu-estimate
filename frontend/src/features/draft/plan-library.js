import { createIdentifier } from '../../shared/browser/identifier';
import { ActionError } from '../../shared/model/action-error';
import { planVault } from './storage/plan-vault';
import { findSavedPlan, uniqueSavedPlans } from './services/saved-plan-key';
import { deviceDraft } from './adapter/device-draft';
import { planSnapshot } from './adapter/portable';
import { estimate } from '../../entities/quote/preview';

export const subscribePlans = planVault.subscribe;

function savedPlans() {
  return uniqueSavedPlans(planVault.read());
}

function storePlan({ source, position = undefined, preserve = false }) {
  const plans = savedPlans();
  const snapshot = deviceDraft.archived({ source, price: estimate(source), position });
  const prior = findSavedPlan(plans, snapshot);
  // Opening a different estimate must not re-date or reorder an existing copy.
  if (preserve && prior) return prior;
  const entry = { id: prior?.id ?? createIdentifier(), at: Date.now(), ...snapshot };
  if (!planVault.replace([entry, ...plans.filter((plan) => plan !== prior)]))
    throw new ActionError('기기 저장 공간을 확인해 주세요.');
  return entry;
}

/** @param {{step: import('../navigation/model/stages').EstimateStage}} [position] */
function savePlan(source, position) {
  return storePlan({ source, position });
}

export function archiveDraft({ data, position }) {
  return storePlan({ source: data, position, preserve: true });
}

export function forgetPlan(id) {
  if (!planVault.replace(savedPlans().filter((plan) => plan.id !== id)))
    throw new ActionError('저장한 견적을 삭제하지 못했어요. 이 기기의 저장 설정을 확인해 주세요.');
}

export function savedPlanFor(data, price, plans = savedPlans()) {
  if (!data.size) return;
  return findSavedPlan(plans, deviceDraft.archived({ source: data, price }));
}

export { savedPlans, savePlan, planSnapshot };
export { savedVersions } from './services/saved-plan-key';
