import { postSubmission } from '../api/requests';
import { readSubmissionReceipt } from '../adapter/receipt';
import type { SubmitRequest } from '../contracts/submission';

// The caller persists the same id and edit key before sending, including after a transport failure.
export async function submitConsultation(request: SubmitRequest) {
  return readSubmissionReceipt(await postSubmission(request));
}
