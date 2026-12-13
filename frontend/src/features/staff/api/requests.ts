import { requestDemo } from '../../../shared/api/request';

import type { StaffAnswerCommand, StaffReviewCommand, StaffStatusCommand } from '../contracts/request';

export const staffApi = {
  list(key: string) {
    return requestDemo('staff', { key });
  },
  detail(key: string, id: string) {
    return requestDemo('staff', { key, id });
  },
  review(request: StaffReviewCommand) {
    return requestDemo('review', request);
  },
  answer(command: StaffAnswerCommand) {
    return requestDemo('answer', command);
  },
  status: {
    set(command: StaffStatusCommand) {
      return requestDemo('status', { ...command, returnList: false });
    },
  },
  remove(key: string, id: string) {
    return requestDemo('remove', { key, id, returnList: false });
  },
};
