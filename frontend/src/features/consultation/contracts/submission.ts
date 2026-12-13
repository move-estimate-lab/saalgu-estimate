// Drafts may carry additional tariff conditions. Contact and consent fields are required for intake.
export interface SubmitRecord {
  name: string;
  phone: string;
  consents: { contact: boolean; partner: boolean; affiliate?: boolean; marketing?: boolean };
  photos: string[];
  photoConsent: boolean;
  [condition: string]: unknown;
}
export interface SubmitRequest {
  id: string;
  record: SubmitRecord;
  editKey: string;
}
export interface ReceiptResponse {
  receipt: string;
  phone?: string;
  quote?: unknown;
}
