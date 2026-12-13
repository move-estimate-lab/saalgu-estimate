import type { EstimateForm } from '../../../entities/estimate/model/form';
import type { Preview } from '../../../entities/quote/contracts/preview';

// The customer's browser retains only the receipt, never a second copy of the answers.
export interface DialReceipt {
  id: string;
  code: string;
  expires: number;
}
export interface DialTicket {
  receipt: DialReceipt;
  estimate: EstimateForm;
  quote: Preview;
}
