import { staffStatuses } from '@move-estimate-lab/quote-domain/intake';
export { staffStatuses };
export type StaffStatus = typeof staffStatuses[number];
export interface StaffStatusCommand {
  key: string;
  id: string;
  expectedStatus: StaffStatus;
  status: StaffStatus;
}
export interface StaffReviewCommand {
  revision: number;
  key: string;
  id: string;
  item: string;
  checked: boolean;
}
export interface StaffRequestSummary {
  id: string;
  created: number;
  status: StaffStatus;
  call: boolean;
  bookingAmount?: number | null;
  service: string | null;
  plan: {
    type: string | null;
    size: string | null;
    storagePacking: string | null;
    helpers0: string | null;
    helpers1: string | null;
  };
}

export interface StaffAnswerCommand {
  key: string;
  id: string;
  revision: number;
  // Current editors send a full condition snapshot. Only private call notes are patched separately.
  answers: {item: string; field: 'note'; value: string}[];
  conditions: import('@move-estimate-lab/quote-domain/estimate-record').EstimateConditions;
}
