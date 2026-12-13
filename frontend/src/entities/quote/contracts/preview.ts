interface PriceRange {
  low: number;
  high: number;
}
export interface Charge extends PriceRange {
  kind?: string;
  stop?: 0 | 1;
  label: string;
  summary: string;
}
interface QuoteBase extends PriceRange {
  version: string;
  fixedAmount?: number;
  quotedOn?: string;
  distanceBasis: string;
  vehicle: string;
  lines: Charge[];
  pendingCarryStops?: (0 | 1)[];
  missing: string[];
}
export type Preview = QuoteBase &
  (
    | { rangeOnly?: false; pendingCosts: string[] }
    | {
        rangeOnly: true;
        // Records saved before comparisons included common charges omit this list.
        pendingCosts?: string[];
        options: (PriceRange & { type: string; label: string; storageExtra: boolean; carryExtra?: boolean; help?: string; staff?: string })[];
      }
  );
