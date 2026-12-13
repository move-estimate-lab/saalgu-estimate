import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { Preview } from '../../../entities/quote/contracts/preview';
import { preparationOverview } from '../../consultation/preparation';
import { libraryTime, savedHeading } from '../services/comparison';
import { savedEstimateDetails } from './conditions';

type SavedPlan = {
  id: string;
  at: number;
  data: EstimateForm;
  price: Preview;
  resume?: { question?: string; chatStreet?: string };
  inactive?: EstimateForm;
};

export function savedCard({ plan, version }: { plan: SavedPlan; version: number }) {
  const { data, price, resume } = plan;
  return {
    id: plan.id,
    timestamp: libraryTime(plan.at),
    heading: savedHeading({ plan, version }),
    preparation: resume ? undefined : preparationOverview(data),
    options: price.rangeOnly ? price.options : undefined,
    summary: savedEstimateDetails(data, price),
  };
}
export type SavedCard = ReturnType<typeof savedCard>;
