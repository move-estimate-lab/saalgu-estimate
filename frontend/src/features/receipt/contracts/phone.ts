export interface ReceiptOwner {
  id: string;
  editKey: string;
}
export interface PhoneCorrection extends ReceiptOwner {
  phone: string;
}
export interface SavedContact {
  phone: string;
  verification: string | null;
  demoVerified: boolean | null;
}
