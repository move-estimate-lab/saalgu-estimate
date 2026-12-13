import { createContext, useContext, type MouseEvent } from 'react';
import type { PlanAnswer } from '../../../entities/plan/services/selection';

export type PlanSelectionHandler = (answer: PlanAnswer, button: HTMLButtonElement) => void;
export const PlanSelectionContext = createContext<PlanSelectionHandler>(() => {
  throw Error('Missing plan selection handler');
});

export function usePlanChoice() {
  const select = useContext(PlanSelectionContext);
  return (answer: PlanAnswer) => (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    select(answer, event.currentTarget);
  };
}
