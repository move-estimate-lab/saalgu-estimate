import { prepareEstimate } from '@move-estimate-lab/quote-domain/estimate-record';
import type { Preview } from '../../../entities/quote/contracts/preview';
import type { EstimateForm } from '../../../entities/estimate/model/form';
import { pendingCostLabels } from '../../../entities/quote/model/pending-cost';
import { cargoItems } from '../../../entities/inventory/model/document';
import { compareCargo } from '../services/compare-cargo';
import { compareConditions, comparePrices, compareExclusions } from '../services/comparison';
import { libraryConditions } from './conditions';
import { cargoDifference } from './cargo-difference';

type Estimate = { data: EstimateForm; price: Preview };

export function comparedPlans(draft: Estimate, stored: Estimate) {
  const current = { ...draft, data: prepareEstimate(draft.data) };
  const saved = { ...stored, data: prepareEstimate(stored.data) };
  const prices = comparePrices(current, saved);
  const facts = compareConditions(
    libraryConditions(current.data, current.price),
    libraryConditions(saved.data, saved.price),
  );
  const changes = [...prices.changes, ...facts.changes];
  const common = [...prices.common, ...facts.common];
  const missing = compareExclusions(pendingCostLabels(current.price, current.data.inventory), pendingCostLabels(saved.price, saved.data.inventory));
  if (missing.current || missing.saved)
    changes.push({ label: '미반영', current: missing.current, saved: missing.saved });
  if (missing.common) common.push({ label: '미반영', current: missing.common, saved: missing.common });
  const diff = compareCargo(cargoItems(current.data), cargoItems(saved.data));
  const cargo = { common: diff.common, changes: diff.changes.map(cargoDifference) };
  const { amount } = prices;
  const same = amount.current === amount.saved && !changes.length && !cargo.changes.length;
  return { amount, changes, common, cargo, same };
}
