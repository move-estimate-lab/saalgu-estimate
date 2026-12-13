import { ActionError } from '../../../shared/model/action-error';
import { staffApi } from '../api/requests';
import { readChecklist, readStaffDetail, readStaffList, readStaffStatus } from '../adapter/responses';
import type { StaffAnswerCommand, StaffReviewCommand, StaffStatusCommand } from '../contracts/request';

// Staff reads always reload the current server revision, including other employees' changes.
export const staffRequests = {
  async list(key: string) {
    return readStaffList(await staffApi.list(key));
  },
  async detail(key: string, id: string) {
    return readStaffDetail(await staffApi.detail(key, id));
  },
  async review(command: StaffReviewCommand) {
    const result = await staffApi.review(command);
    if (result && typeof result === 'object' && 'conflict' in result)
      throw new ActionError('견적이 변경됐어요. 새로고침 후 확인해 주세요.');
    return readChecklist(result);
  },
  async answer(command: StaffAnswerCommand) {
    const response = await staffApi.answer(command);
    if (response && typeof response === 'object' && 'conflict' in response)
      throw new ActionError('다른 상담사가 변경했어요. 목록에서 다시 열어 주세요.');
    return readStaffDetail(response);
  },
  status: {
    async set(command: StaffStatusCommand) {
      return readStaffStatus(await staffApi.status.set(command));
    },
  },
  async remove(key: string, id: string) {
    await staffApi.remove(key, id);
  },
};
