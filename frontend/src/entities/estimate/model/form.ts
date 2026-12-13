import type {EstimateConditions} from '@move-estimate-lab/quote-domain/estimate-record';
import type {ServiceRecord} from '@move-estimate-lab/quote-domain/selection';

export type {StopNumber} from '@move-estimate-lab/quote-domain/estimate-record';

// Origin flags are only used while editing. The public estimate excludes them.
export type EstimateContact = {
  nameFromAccount?: true;
  phoneFromAccount?: true;
  name?: string;
  phone?: string;
  contactTime?: string;
  demoVerified?: boolean;
  verification?: string;
  authReset?: boolean;
  consents?: Record<string, boolean>;
};

export type EstimateForm = EstimateConditions & ServiceRecord & EstimateContact;
