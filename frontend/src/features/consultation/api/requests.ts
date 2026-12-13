import { requestDemo } from '../../../shared/api/request';
import type { SubmitRequest } from '../contracts/submission';

export function postSubmission(request: SubmitRequest): Promise<unknown> {
  return requestDemo('submit', request);
}
