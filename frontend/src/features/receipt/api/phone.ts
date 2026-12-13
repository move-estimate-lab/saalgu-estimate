import type { PhoneCorrection } from '../contracts/phone';
import { requestDemo } from '../../../shared/api/request';

export const receiptApi = {
  correctPhone(request: PhoneCorrection) {
    return requestDemo('correct-phone', request);
  },
};
