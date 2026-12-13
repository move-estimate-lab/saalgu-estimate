import { requestDemo } from '../../../shared/api/request';

export const shareApi = {
  create(kind: string, data: object) {
    return requestDemo('link', { kind, data });
  },
  revoke({ token, revoke }: { token: string; revoke: string }) {
    return requestDemo('revoke', { token, revoke });
  },
  read(token: string, pin: string) {
    return requestDemo('read', { token, pin });
  },
};
