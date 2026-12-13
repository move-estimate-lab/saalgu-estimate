import { receiptApi } from '../api/phone';
import { readSavedContact } from '../adapter/contact';
import type { PhoneCorrection } from '../contracts/phone';
export async function saveReceiptPhone(command: PhoneCorrection) {
  return readSavedContact(await receiptApi.correctPhone(command));
}
