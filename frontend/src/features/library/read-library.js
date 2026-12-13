import { currentShareLinks } from './storage/link-owners';
import { estimate } from '../../entities/quote/preview';
import { previewQuery } from '../../entities/quote/query/preview';
import { savedCard } from './adapter/saved-card';
import { savedEstimateDetails } from './adapter/conditions';
import { savedPlans, subscribePlans, savedPlanFor, savedVersions } from '../draft/plan-library';
import { recentStorage } from '../draft/recent-storage';

export function readSavedEstimates(x) {
  const current = estimate(x);
  const plans = savedPlans();
  const saved = Boolean(savedPlanFor(x, current, plans));
  return { current, plans, saved };
}

export function readLibrary(x) {
  const overview = savedOverview(x);
  return {
    ...overview,
    summary: x.size ? savedEstimateDetails(x, overview.current) : undefined,
    links: currentShareLinks(),
    recent: !!recentStorage.read(),
  };
}

export function savedOverview(x) {
  const { plans, current, saved } = readSavedEstimates(x);
  return { current, saved, cards: savedVersions(plans).map(savedCard) };
}

// A confirmed server price can distinguish a saved quote from the local preview.
export function subscribeSavedEstimates(listener) {
  const stopLibrary = subscribePlans(listener);
  const stopPrice = previewQuery.subscribe(listener);
  return () => {
    stopLibrary();
    stopPrice();
  };
}
