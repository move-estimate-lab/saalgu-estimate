import { shareApi } from '../api/share';
import { readSharedResponse } from '../adapter/shared-estimate';

export async function readSharedEstimate(token: string, pin: string) {
  return readSharedResponse(await shareApi.read(token, pin));
}
